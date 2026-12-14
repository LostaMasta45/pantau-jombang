import {test} from 'node:test';
import assert from 'node:assert/strict';
import {promises as fs} from 'node:fs';
import {randomUUID} from 'node:crypto';
import sharp from 'sharp';
import {failedSample, fingerprint, validSample, probeFailure} from '../lib/health/analysis';
import {unknownHealth, matchesHealth} from '../lib/camera-health';

const at = 1800000000000;
async function frame(overlay = 0, dark = false, shift = 0) {
  const pixels = Buffer.alloc(100 * 100 * 3);
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
    const n = dark ? 3 : Math.max(0, Math.min(255, 35 + ((x * 9 + y * 7 + shift) % 170)));
    for (let c = 0; c < 3; c++) pixels[(y * 100 + x) * 3 + c] = y < 10 ? overlay : n;
  }
  return sharp(pixels, {raw: {width: 100, height: 100, channels: 3}}).jpeg({quality: 100}).toBuffer();
}
test('offline needs three failures spaced by 30 seconds; a good sample recovers', async () => {
  const first = failedSample(undefined, at, 6000, 'timeout');
  assert.equal(first.status, 'rechecking');
  assert.equal(failedSample(first, at + 1, 1, 'timeout').failures, 1);
  const second = failedSample(first, at + 30000, 6000, 'timeout');
  const third = failedSample(second, at + 60000, 6000, 'placeholder');
  assert.equal(second.status, 'rechecking'); assert.equal(third.status, 'unavailable');
  const recovered = validSample(third, await fingerprint(await frame()), undefined, at + 90000, 10);
  assert.equal(recovered.health.status, 'connected'); assert.equal(recovered.health.failures, 0);
});
test('three valid center samples spanning ten minutes can suggest a freeze; clear change ends it', async () => {
  const sample = await fingerprint(await frame());
  const first = validSample(undefined, sample, undefined, at, 20);
  const second = validSample(first.health, sample, first.evidence, at + 300000, 20);
  assert.notEqual(second.health.freshness, 'suspected-frozen');
  const third = validSample(second.health, sample, second.evidence, at + 600000, 20);
  assert.equal(third.health.freshness, 'suspected-frozen');
  assert.equal(validSample(third.health, await fingerprint(await frame(0, false, 70)), third.evidence, at + 900000, 20).health.freshness, 'changed');
});
test('small changes in a quiet scene do not count as repeated frozen frames', async () => {
  const sample = await fingerprint(await frame());
  const slight = {...sample, pixels: Uint8Array.from(sample.pixels, n => n === 255 ? n - 1 : n + 1)};
  const first = validSample(undefined, sample, undefined, at, 20);
  const second = validSample(first.health, slight, first.evidence, at + 300000, 20);
  const third = validSample(second.health, sample, second.evidence, at + 600000, 20);
  assert.equal(third.health.status, 'connected');
  assert.equal(third.health.freshness, 'unverified');
});
test('a changed clock at the edge does not establish scene freshness', async () => {
  const first = validSample(undefined, await fingerprint(await frame(0)), undefined, at, 20);
  const second = validSample(first.health, await fingerprint(await frame(255)), first.evidence, at + 300000, 20);
  const third = validSample(second.health, await fingerprint(await frame(100)), second.evidence, at + 600000, 20);
  assert.equal(third.health.freshness, 'suspected-frozen');
});
test('night/low-information images stay connected without a frozen or offline claim', async () => {
  const sample = await fingerprint(await frame(0, true));
  let result = validSample(undefined, sample, undefined, at, 20);
  for (let i = 1; i < 4; i++) result = validSample(result.health, sample, result.evidence, at + i * 300000, 20);
  assert.equal(result.health.status, 'connected'); assert.equal(result.health.freshness, 'unverified');
});
test('restart rebuilds evidence, failed samples are not visual samples, source timestamp is optional', async () => {
  const sample = await fingerprint(await frame());
  const first = validSample(undefined, sample, undefined, at, 20);
  const failed = failedSample(first.health, at + 300000, 6000, 'timeout');
  assert.equal(failed.evidence.samples, 1);
  const restarted = validSample(failed, sample, undefined, at + 600000, 20);
  assert.equal(restarted.health.evidence.samples, 1); assert.equal(restarted.health.freshness, 'unverified'); assert.equal(restarted.health.frameAt, null);
  assert.equal(validSample(first.health, sample, first.evidence, at + 600000, 20, at).health.freshness, 'delayed');
});
test('invalid images are rejected by decoder', async () => {
  await assert.rejects(fingerprint(Buffer.from([255,216,1,2,255,217])));
});
test('shared connection/authentication/TLS outages preserve each camera state', () => {
  const previous = {...unknownHealth(), status: 'connected' as const};
  for (const code of ['ECONNRESET','SOURCE_AUTH','SOURCE_CERTIFICATE_REJECTED']) {
    const result = probeFailure(previous, Object.assign(new Error('source'), {code}), at, 100);
    assert(result.sourceReason); assert.equal(result.health, previous); assert.equal(result.health!.failures, 0);
  }
  const timeout = probeFailure(previous, new DOMException('timeout', 'TimeoutError'), at, 6000);
  assert.equal(timeout.sourceReason, null); assert.equal(timeout.health!.status, 'rechecking'); assert.equal(timeout.health!.reason, 'timeout');
});
test('small pixel noise and frequent early samples do not prove freshness or a freeze', async () => {
  const sample = await fingerprint(await frame());
  const first = validSample(undefined, sample, undefined, at, 20);
  const noisy = {...sample, pixels: Uint8Array.from(sample.pixels, n => Math.min(255,n + 1))};
  const second = validSample(first.health, noisy, first.evidence, at + 1000, 20);
  const third = validSample(second.health, sample, second.evidence, at + 2000, 20);
  assert.equal(third.health.freshness, 'unverified');
});
test('local store: atomic reads, exclusive worker, stale heartbeat, cooldown, bounded queue, cache-only API', async () => {
  process.env.CAMERA_HEALTH_DIR = `.local/camera-health-test-${randomUUID()}`;
  const store = await import('../lib/health/store');
  const {cameras} = await import('../lib/catalog');
  const {GET, POST} = await import('../app/api/camera-health/route');
  try {
    const empty = store.publicSnapshot(await store.readSnapshot(), undefined, at);
    assert.equal(empty.workerState, 'not-started'); assert.equal(empty.cameras[cameras[0].id].status, 'unknown');
    const release = await store.acquireLock('worker'); await assert.rejects(store.acquireLock('worker')); await release();
    const snapshot = store.emptySnapshot();
    const id = cameras[0].id;
    snapshot.cameras[id] = {...unknownHealth(), checkedAt: at, status: 'connected', stale: false};
    snapshot.worker = {pid: process.pid, startedAt: at, heartbeat: at, queue: 0, cpuPercent: 0, memoryBytes: 0, storageBytes: 0, sourceResponseMs: null};
    await store.atomicJson('snapshot.json', snapshot);
    assert.equal(store.publicSnapshot(snapshot, [id], at + 1000).cameras[id].stale, false);
    assert.equal(store.publicSnapshot(snapshot, [id], at + 31000).workerState, 'stopped');
    assert.equal(store.publicSnapshot(snapshot, [id], at + 31000).cameras[id].stale, true);
    snapshot.worker.heartbeat = at + 1000000;
    assert.equal(store.publicSnapshot(snapshot, [id], at + 1000000).cameras[id].stale, true);
    assert.equal(matchesHealth(store.publicSnapshot(snapshot, [id], at + 1000000).cameras[id], 'Tersambung'), false);
    assert.equal((await store.enqueueRecheck([id], at)).accepted, true);
    assert.equal((await store.enqueueRecheck([id], at + 100)).accepted, false);
    assert.deepEqual(await store.consumeRequests(), [id]); assert.deepEqual(await store.consumeRequests(), []);
    await assert.rejects(store.enqueueRecheck(cameras.slice(0,5).map(c => c.id)));
    await assert.rejects(store.enqueueRecheck([-1]));
    for (const camera of cameras) await store.enqueueRecheck([camera.id], at + 61000);
    assert.equal((await store.consumeRequests()).length, cameras.length);
    const before = await fs.readFile(`${store.healthDirectory}/snapshot.json`, 'utf8');
    const responses = await Promise.all(Array.from({length: 30}, () => GET(new Request('http://localhost/api/camera-health'))));
    assert(responses.every(response => response.ok));
    assert.equal(await fs.readFile(`${store.healthDirectory}/snapshot.json`, 'utf8'), before);
    assert.equal((await GET(new Request('http://localhost/api/camera-health?ids=-1'))).status, 400);
    assert.equal((await POST(new Request('http://localhost/api/camera-health', {method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ids: [id]})}))).status, 200);
    assert.equal((await POST(new Request('http://localhost/api/camera-health', {method: 'POST', body: JSON.stringify({ids: [-1]})}))).status, 400);
    assert.equal((await POST(new Request('http://localhost/api/camera-health', {method: 'POST', headers: {origin:'http://other'}, body: '{}'}))).status, 403);
  } finally {await fs.rm(store.healthDirectory, {recursive: true, force: true});}
});
