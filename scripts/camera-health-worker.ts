import {setTimeout as delay} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
import {monitorIds} from '../lib/catalog';
import {cameraFrames, cameraSnapshot, publicSession, forgetSession} from '../lib/upstream-core';
import {sourceAgent} from '../lib/source-tls';
import type {HealthEvent, HealthReason, HealthSnapshot} from '../lib/camera-health';
import {fingerprint, validSample, probeFailure, sharedSourceFailure, type Evidence} from '../lib/health/analysis';
import {acquireLock, atomicJson, consumeRequests, readHistory, readSnapshot, retentionMs, historyLimit, storageSize} from '../lib/health/store';
import {refreshBmkgRainFrame} from '../lib/weather/bmkg-rain';
import {refreshRainViewerLatest} from '../lib/weather/rainviewer-radar';

const once = process.argv.includes('--once');
const PROBE_INTERVAL_MS = Math.max(300_000, Number(process.env.HEALTH_PROBE_INTERVAL_MS || 900_000)); // 15m default
const UNAVAILABLE_INTERVAL_MS = Math.max(600_000, Number(process.env.HEALTH_UNAVAILABLE_INTERVAL_MS || 1_200_000)); // 20m default
const RECHECK_INTERVAL_MS = 45_000;
const LIVE_CHECK_INTERVAL_MS = Math.max(60_000, Number(process.env.HEALTH_LIVE_INTERVAL_MS || 300_000)); // 5m default
const MAX_CONCURRENCY = 1;
const now = Date.now();
const release = await acquireLock('worker');
let stopping = false, stopped = false;
const shutdown = new AbortController();
const stop = () => { stopping = true; shutdown.abort(); };
process.once('SIGINT', stop); process.once('SIGTERM', stop);
let snapshot: HealthSnapshot = await readSnapshot();
let history: HealthEvent[] = (await readHistory()).filter(e => e.at > now - retentionMs);
const evidence = new Map<number, Evidence>();
// Gently stagger initial probes by 1s each so cold starts never burst upstream Apache.
const nextDue = new Map(monitorIds.map((id, idx) => [id, now + (once ? 0 : idx * 1000)]));
const inFlight = new Set<number>();
let sourcePending: Promise<boolean> | null = null;
let sourceCheckedAt = 0, checkpointAt = 0, rainCheckedAt = 0, interruptStreak = 0;
let cpuAt = performance.now(), cpu = process.cpuUsage();
let persistChain = Promise.resolve();
// Historical samples remain; new process must rebuild evidence before a new suspicion.
for (const health of Object.values(snapshot.cameras)) {health.freshness = 'unverified'; health.evidence = {samples: 0, since: null, comparedAt: null, hashDistance: null, pixelDifference: null};}
snapshot.worker = {pid: process.pid, startedAt: now, heartbeat: now, queue: monitorIds.length, memoryBytes: 0, cpuPercent: 0, storageBytes: 0, sourceResponseMs: null};

function interrupt(reason: HealthReason) {
  forgetSession(); sourceCheckedAt = 0;
  interruptStreak = Math.min(interruptStreak + 1, 3);
  const retryDelay = Math.min(180_000, 60_000 * interruptStreak);
  if (snapshot.source.state !== 'interrupted') history.push({at: Date.now(), cameraId: null, status: 'unknown', freshness: 'unverified', ok: false, reason, responseMs: 0, sourceState: 'interrupted'});
  snapshot.source = {state: 'interrupted', reason, since: snapshot.source.state === 'interrupted' ? snapshot.source.since : Date.now(), retryAt: Date.now() + retryDelay};
}
async function readySource() {
  if (snapshot.source.state === 'interrupted' && Date.now() < (snapshot.source.retryAt || 0)) return false;
  if (snapshot.source.state === 'ready' && Date.now() - sourceCheckedAt < 60_000) return true;
  if (sourcePending) return sourcePending;
  sourcePending = (async () => {
    const start = performance.now();
    try {
      await publicSession();
      interruptStreak = 0;
      if (snapshot.source.state === 'interrupted') history.push({at: Date.now(), cameraId: null, status: 'unknown', freshness: 'unverified', ok: true, reason: null, responseMs: Math.round(performance.now() - start), sourceState: 'ready'});
      snapshot.source = {state: 'ready', since: Date.now(), reason: null, retryAt: null};
      snapshot.worker!.sourceResponseMs = Math.round(performance.now() - start); sourceCheckedAt = Date.now(); return true;
    } catch (error) {interrupt(sharedSourceFailure(error) || 'authentication'); return false;}
    finally {sourcePending = null;}
  })();
  return sourcePending;
}
async function probe(id: number) {
  if (inFlight.has(id) || stopping) return;
  inFlight.add(id);
  try {
    if (!await readySource() || stopping) return;
    const start = performance.now(), previous = snapshot.cameras[id];
    try {
      // Session is ready. The entire single-frame probe, including decoding, is bounded.
      const jpeg = await cameraSnapshot(id, AbortSignal.any([shutdown.signal, AbortSignal.timeout(6000)]), 1);
      const sample = await fingerprint(jpeg);
      if (stopping || snapshot.source.state === 'interrupted') return;
      const result = validSample(previous, sample, evidence.get(id), Date.now(), Math.round(performance.now() - start));
      snapshot.cameras[id] = result.health; evidence.set(id, result.evidence);
      snapshot.worker!.sourceResponseMs = result.health.responseMs;
      history.push({at: result.health.checkedAt, cameraId: id, status: result.health.status, freshness: result.health.freshness, reason: null, ok: true, responseMs: result.health.responseMs!, previous: previous?.status, hash: sample.digest, evidence: result.health.evidence});
      nextDue.set(id, Date.now() + PROBE_INTERVAL_MS);
    } catch (error) {
      if (stopping) return;
      const failure = probeFailure(previous, error, Date.now(), Math.round(performance.now() - start));
      if (failure.sourceReason) {interrupt(failure.sourceReason); return;}
      if (snapshot.source.state === 'interrupted') return;
      const health = failure.health!;
      snapshot.cameras[id] = health;
      history.push({at: health.checkedAt, cameraId: id, status: health.status, freshness: health.freshness, reason: health.reason, ok: false, responseMs: health.responseMs!, previous: previous?.status});
      nextDue.set(id, Date.now() + (health.status === 'unavailable' ? UNAVAILABLE_INTERVAL_MS : RECHECK_INTERVAL_MS));
    }
  } finally {inFlight.delete(id);}
}
// Sample the video separately from still-photo availability. A static scene
// or one stalled camera must never mark the entire public source offline.
const featured = [134, 122, 151].filter(id => monitorIds.includes(id));
const liveIds = featured.length ? featured : monitorIds.slice(0, 3);
let liveIndex = 0, nextLive = 0;
delete snapshot.liveCheck;
async function checkLive(id: number) {
  inFlight.add(id);
  const started = Date.now();
  let first: Buffer | undefined;
  let firstFrameMs: number | null = null;
  let changed: boolean | null = null;
  let frames = 0;
  try {
    const signal = AbortSignal.any([shutdown.signal, AbortSignal.timeout(18_000)]);
    if (!await readySource() || stopping) return;
    for await (const jpeg of cameraFrames(id, signal)) {
      await fingerprint(jpeg);
      frames++;
      if (first) {changed = !first.equals(jpeg); break;}
      first = jpeg;
      firstFrameMs = Date.now() - started;
    }
  } catch { /* Preserve the number of valid frames received before the timeout. */ }
  finally {
    inFlight.delete(id);
    if (!stopping) snapshot.liveCheck = {cameraId: id, checkedAt: started, frames, firstFrameMs, changed};
  }
}

function pollBmkgRain() {
  if (stopping || Date.now() - rainCheckedAt < 300_000) return;
  rainCheckedAt = Date.now();
  // Best-effort refresh of live Doppler radar + BMKG Himawari-9 archive; never interrupts camera probing.
  void refreshRainViewerLatest().catch(() => {});
  void refreshBmkgRainFrame(false).catch(() => {});
}
function persist(force = false) {
  persistChain = persistChain.then(async () => {
    const stamp = Date.now();
    if (force || stamp - checkpointAt >= 10_000) {
      // Aggregate in the worker; API never scans all logs for dashboard counters.
      history = history.filter(e => e.at >= stamp - retentionMs);
      let serialized = JSON.stringify(history);
      // Reserve space for snapshot, atomic temporary copies, requests, and lock metadata.
      while (Buffer.byteLength(serialized) > historyLimit / 2 - 2_000_000) {history.splice(0, Math.max(1, Math.ceil(history.length / 10))); serialized = JSON.stringify(history);}
      snapshot.aggregates = {};
      snapshot.sourceHistory = history.filter(event => event.cameraId === null).slice(-100);
      for (const event of history) {
        if (event.cameraId === null) continue;
        const row = snapshot.aggregates[event.cameraId] ||= {day: {total: 0, successful: 0}, week: {total: 0, successful: 0}};
        row.week.total++; row.week.successful += Number(event.ok);
        if (event.at >= stamp - 86400_000) {row.day.total++; row.day.successful += Number(event.ok);}
      }
      await atomicJson('history.json', history); checkpointAt = stamp;
    }
    const elapsed = performance.now() - cpuAt, usage = process.cpuUsage(cpu); cpu = process.cpuUsage(); cpuAt = performance.now();
    snapshot.worker = {...snapshot.worker!, heartbeat: stopped ? 0 : stamp, queue: [...nextDue].filter(([id, due]) => due <= stamp || inFlight.has(id)).length, memoryBytes: process.memoryUsage().rss, cpuPercent: Math.round((usage.user + usage.system) / (elapsed * 1000) * 1000) / 10, storageBytes: await storageSize()};
    snapshot.updatedAt = stamp;
    await atomicJson('snapshot.json', snapshot);
  });
  return persistChain;
}
let heartbeat: ReturnType<typeof setInterval> | undefined;
try {
  await persist(true);
  pollBmkgRain();
  heartbeat = setInterval(() => {void persist().catch(() => stop());}, 10_000);
  console.log(`Monitoring lokal: ${monitorIds.length} kamera; maksimal ${MAX_CONCURRENCY} probe; interval ${Math.round(PROBE_INTERVAL_MS / 60_000)}m / live ${Math.round(LIVE_CHECK_INTERVAL_MS / 60_000)}m; ${once ? 'satu putaran' : 'terjadwal'}.`);
  if (once) {
    let index = 0;
    await Promise.all(Array.from({length: MAX_CONCURRENCY}, async () => {while (!stopping && index < monitorIds.length) {await probe(monitorIds[index++]); if (snapshot.source.state === 'interrupted') break;}}));
  } else {
    while (!stopping) {
      pollBmkgRain();
      const liveId = liveIds[liveIndex];
      if (Date.now() >= nextLive && inFlight.size < MAX_CONCURRENCY && !inFlight.has(liveId)) {
        nextLive = Date.now() + LIVE_CHECK_INTERVAL_MS;
        liveIndex = (liveIndex + 1) % liveIds.length;
        void checkLive(liveId);
      }
      for (const id of await consumeRequests()) {
        // Manual requests cannot bypass the offline confirmation interval.
        const health = snapshot.cameras[id];
        nextDue.set(id, health?.status === 'rechecking' ? Math.max(Date.now(), health.checkedAt + 30_000) : Date.now());
      }
      const due = [...nextDue].filter(([id, at]) => at <= Date.now() && !inFlight.has(id)).slice(0, Math.max(0, MAX_CONCURRENCY - inFlight.size));
      if (snapshot.source.state !== 'interrupted' || Date.now() >= (snapshot.source.retryAt || 0)) for (const [id] of due) void probe(id).catch(() => stop());
      await delay(1000, undefined, {signal: shutdown.signal}).catch(() => {});
    }
    while (inFlight.size) await delay(50);
  }
} finally {
  clearInterval(heartbeat); stopped = true;
  try {await persist(true);} finally {sourceAgent.destroy(); await release();}}
console.log('Worker selesai; histori dipertahankan.');
