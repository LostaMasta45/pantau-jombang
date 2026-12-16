import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {UpstreamStreamHub} from '../lib/stream-hub';

test('5 concurrent viewers share 1 upstream stream and late joiners get cached frame instantly', async () => {
  let upstreamOpens = 0;
  let abortedCount = 0;

  const hub = new UpstreamStreamHub({
    idleGraceMs: 60,
    liveReuseMaxAgeMs: 5_000,
    frameStreamFactory: async function* (monitorId, signal) {
      upstreamOpens++;
      signal.addEventListener('abort', () => {
        abortedCount++;
      });
      let seq = 1;
      while (!signal.aborted) {
        yield Buffer.from(`cam-${monitorId}-frame-${seq++}`);
        await delay(25, undefined, {signal}).catch(() => {});
      }
    },
  });

  // Start 5 concurrent viewers on monitor 134
  const viewers = Array.from({length: 5}, async () => {
    const controller = new AbortController();
    const received: string[] = [];
    for await (const frame of hub.subscribe(134, controller.signal)) {
      received.push(frame.toString('utf8'));
      if (received.length >= 2) {
        controller.abort();
        break;
      }
    }
    return received;
  });

  const results = await Promise.all(viewers);
  assert.equal(upstreamOpens, 1, 'Expected exactly 1 upstream stream for 5 concurrent viewers');
  for (const frames of results) {
    assert.equal(frames.length, 2);
    assert.ok(frames[0].startsWith('cam-134-frame-'));
  }

  // Reconnect within the 60ms idle grace period -> reuses the SAME upstream stream (still 1!)
  assert.equal(hub.hasFreshLiveChannel(134), true);
  const reconnectController = new AbortController();
  const reconnectStart = performance.now();
  let reconnectedFrame = '';
  for await (const frame of hub.subscribe(134, reconnectController.signal)) {
    reconnectedFrame = frame.toString('utf8');
    reconnectController.abort();
    break;
  }
  const reconnectMs = performance.now() - reconnectStart;
  assert.equal(upstreamOpens, 1, 'Reconnect inside grace window must reuse existing upstream');
  assert.ok(reconnectedFrame.startsWith('cam-134-frame-'));
  assert.ok(reconnectMs < 20, `Cached first frame should be instant (got ${reconnectMs.toFixed(1)}ms)`);

  // Wait past idleGraceMs -> upstream stream closes cleanly with zero leaks
  await delay(100);
  assert.equal(abortedCount, 1);
  assert.equal(hub.stats().activeStreams, 0);
  hub.dispose();
});

test('snapshot reuses active live frame, coalesces concurrent requests, and caches within TTL', async () => {
  let snapshotCalls = 0;
  const hub = new UpstreamStreamHub({
    idleGraceMs: 40,
    snapshotTtlMs: 2_000,
    liveReuseMaxAgeMs: 2_000,
    frameStreamFactory: async function* (_id, signal) {
      yield Buffer.from('live-jpeg-bytes');
      await delay(500, undefined, {signal}).catch(() => {});
    },
    snapshotLoader: async (monitorId, signal) => {
      snapshotCalls++;
      await delay(30, undefined, {signal});
      return Buffer.from(`snap-${monitorId}-${snapshotCalls}`);
    },
  });

  // 1) 5 concurrent snapshot calls on monitor 122 (no live stream) -> ONLY 1 upstream call
  const snaps = await Promise.all(
    Array.from({length: 5}, () => hub.snapshot(122, new AbortController().signal)),
  );
  assert.equal(snapshotCalls, 1);
  for (const s of snaps) assert.equal(s.toString('utf8'), 'snap-122-1');

  // 2) Next call within TTL -> served from cache (still 1 call total)
  const cachedSnap = await hub.snapshot(122, new AbortController().signal);
  assert.equal(snapshotCalls, 1);
  assert.equal(cachedSnap.toString('utf8'), 'snap-122-1');

  // 3) Monitor 134 has an active live stream -> snapshot reuses live frame (0 snapshotLoader calls!)
  const subCtrl = new AbortController();
  const iter = hub.subscribe(134, subCtrl.signal);
  const first = await iter.next();
  assert.equal(first.value?.toString('utf8'), 'live-jpeg-bytes');

  const fromLive = await hub.snapshot(134, new AbortController().signal);
  assert.equal(fromLive.toString('utf8'), 'live-jpeg-bytes');
  assert.equal(snapshotCalls, 1, 'Should reuse live frame without calling snapshotLoader');

  subCtrl.abort();
  await iter.return(undefined);
  hub.dispose();
});

test('upstream failure propagates cleanly to waiting subscribers and resets channel', async () => {
  let attempts = 0;
  const hub = new UpstreamStreamHub({
    idleGraceMs: 0,
    frameStreamFactory: async function* () {
      attempts++;
      if (attempts === 1) throw new Error('Upstream 503');
      yield Buffer.from('recovered-frame');
    },
  });

  await assert.rejects(async () => {
    for await (const _frame of hub.subscribe(151, new AbortController().signal)) {
      // should reject before yielding
    }
  }, /Upstream 503/);

  assert.equal(hub.stats().activeStreams, 0);

  // Subsequent attempt recovers cleanly
  const ctrl = new AbortController();
  let got = '';
  for await (const frame of hub.subscribe(151, ctrl.signal)) {
    got = frame.toString('utf8');
    ctrl.abort();
    break;
  }
  assert.equal(got, 'recovered-frame');
  assert.equal(attempts, 2);
  hub.dispose();
});
