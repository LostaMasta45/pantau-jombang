/**
 * Shared upstream stream multiplexer (fan-out) & coalesced snapshot cache.
 *
 * - Ensures N concurrent viewers of the same camera share AT MOST 1 upstream
 *   MJPEG connection to Diskominfo (saving ~90%+ upstream connections & bandwidth).
 * - Delivers the cached latest valid frame to joining/reconnecting viewers in <5ms.
 * - Keeps the upstream open for a brief idle grace window (default 6s) so the
 *   55-second HTTP response rollover reconnects seamlessly without re-handshaking.
 * - Coalesces concurrent single-frame snapshot requests and reuses live frames when fresh.
 */

import {cameraFrames, cameraSnapshot} from './upstream-core';

export type FrameStreamFactory = (monitorId: number, signal: AbortSignal) => AsyncIterable<Buffer>;
export type SnapshotLoader = (monitorId: number, signal: AbortSignal) => Promise<Buffer>;

export type HubConfig = {
  idleGraceMs?: number;
  snapshotTtlMs?: number;
  liveReuseMaxAgeMs?: number;
  maxSnapshotCache?: number;
  frameStreamFactory?: FrameStreamFactory;
  snapshotLoader?: SnapshotLoader;
};

type Subscriber = {
  id: number;
  onFrame: (frame: Buffer) => void;
  onError: (error: unknown) => void;
  onEnd: () => void;
};

type SharedChannel = {
  monitorId: number;
  controller: AbortController;
  subscribers: Map<number, Subscriber>;
  lastFrame: Buffer | null;
  lastFrameAt: number;
  firstFramePromise: Promise<Buffer>;
  idleTimer: ReturnType<typeof setTimeout> | null;
  closed: boolean;
};

type CachedSnapshot = {
  body: Buffer;
  storedAt: number;
};

export type HubStats = {
  activeStreams: number;
  totalSubscribers: number;
  cachedSnapshots: number;
};

export class UpstreamStreamHub {
  private readonly channels = new Map<number, SharedChannel>();
  private readonly snapshots = new Map<number, CachedSnapshot>();
  private readonly pendingSnapshots = new Map<number, Promise<Buffer>>();
  private nextSubId = 1;

  private readonly idleGraceMs: number;
  private readonly snapshotTtlMs: number;
  private readonly liveReuseMaxAgeMs: number;
  private readonly maxSnapshotCache: number;
  private readonly frameStreamFactory: FrameStreamFactory;
  private readonly snapshotLoader: SnapshotLoader;

  constructor(config: HubConfig = {}) {
    this.idleGraceMs = config.idleGraceMs ?? 6_000;
    this.snapshotTtlMs = config.snapshotTtlMs ?? 15_000;
    this.liveReuseMaxAgeMs = config.liveReuseMaxAgeMs ?? 3_000;
    this.maxSnapshotCache = config.maxSnapshotCache ?? 80;
    this.frameStreamFactory = config.frameStreamFactory ?? cameraFrames;
    this.snapshotLoader = config.snapshotLoader ?? ((id, signal) => cameraSnapshot(id, signal));
  }

  hasFreshLiveChannel(monitorId: number, now = Date.now()): boolean {
    const channel = this.channels.get(monitorId);
    return Boolean(
      channel &&
        !channel.closed &&
        channel.lastFrame &&
        now - channel.lastFrameAt <= this.snapshotTtlMs,
    );
  }

  stats(): HubStats {
    let totalSubscribers = 0;
    for (const ch of this.channels.values()) totalSubscribers += ch.subscribers.size;
    return {
      activeStreams: this.channels.size,
      totalSubscribers,
      cachedSnapshots: this.snapshots.size,
    };
  }

  /**
   * Subscribe to a shared live frame stream for `monitorId`.
   * Waits for the first valid frame (or delivers the fresh cached frame immediately),
   * then yields subsequent frames as they arrive from the single shared upstream.
   */
  async *subscribe(monitorId: number, signal: AbortSignal): AsyncGenerator<Buffer, void, void> {
    signal.throwIfAborted();
    const channel = this.getOrStartChannel(monitorId);
    if (channel.idleTimer) {
      clearTimeout(channel.idleTimer);
      channel.idleTimer = null;
    }

    const subId = this.nextSubId++;
    let latestUnread: Buffer | null = null;
    let streamError: unknown = null;
    let ended = false;
    let wake: (() => void) | null = null;

    const notify = () => {
      if (wake) {
        const fn = wake;
        wake = null;
        fn();
      }
    };

    const subscriber: Subscriber = {
      id: subId,
      onFrame(frame) {
        // Always keep the freshest frame so slow clients never build unbounded memory queues.
        latestUnread = frame;
        notify();
      },
      onError(error) {
        streamError = error;
        ended = true;
        notify();
      },
      onEnd() {
        ended = true;
        notify();
      },
    };

    channel.subscribers.set(subId, subscriber);
    const onAbort = () => notify();
    signal.addEventListener('abort', onAbort, {once: true});

    try {
      // Fast path: deliver fresh cached frame in <1ms if the shared stream is already flowing.
      if (channel.lastFrame && Date.now() - channel.lastFrameAt <= this.liveReuseMaxAgeMs) {
        yield channel.lastFrame;
      } else {
        const first = await new Promise<Buffer>((resolve, reject) => {
          if (signal.aborted) {
            reject(signal.reason ?? new Error('Aborted'));
            return;
          }
          const abortFirst = () => reject(signal.reason ?? new Error('Aborted'));
          signal.addEventListener('abort', abortFirst, {once: true});
          channel.firstFramePromise.then(
            frame => {
              signal.removeEventListener('abort', abortFirst);
              resolve(frame);
            },
            err => {
              signal.removeEventListener('abort', abortFirst);
              reject(err);
            },
          );
        });
        latestUnread = null;
        yield first;
      }

      while (!signal.aborted) {
        if (latestUnread) {
          const frame = latestUnread;
          latestUnread = null;
          yield frame;
          continue;
        }
        if (ended) {
          if (streamError) throw streamError;
          return;
        }
        await new Promise<void>(resolve => {
          wake = resolve;
        });
      }
    } finally {
      signal.removeEventListener('abort', onAbort);
      channel.subscribers.delete(subId);
      if (channel.subscribers.size === 0 && !channel.closed) {
        this.scheduleIdleShutdown(channel);
      }
    }
  }

  /**
   * Fetch a single JPEG snapshot for `monitorId`, reusing:
   * 1) Fresh frame from an already-running SharedChannel (0 upstream calls)
   * 2) Bounded in-memory TTL cache (0 upstream calls)
   * 3) Coalesced in-flight upstream promise (1 call for N simultaneous callers)
   */
  async snapshot(monitorId: number, signal: AbortSignal): Promise<Buffer> {
    signal.throwIfAborted();
    const now = Date.now();

    const live = this.channels.get(monitorId);
    if (live && !live.closed && live.lastFrame && now - live.lastFrameAt <= this.liveReuseMaxAgeMs) {
      return live.lastFrame;
    }

    const cached = this.snapshots.get(monitorId);
    if (cached && now - cached.storedAt <= this.snapshotTtlMs) {
      return cached.body;
    }

    let pending = this.pendingSnapshots.get(monitorId);
    if (!pending) {
      const upstreamSignal = AbortSignal.timeout(15_000);
      pending = this.snapshotLoader(monitorId, upstreamSignal)
        .then(body => {
          this.storeSnapshot(monitorId, body);
          return body;
        })
        .finally(() => {
          if (this.pendingSnapshots.get(monitorId) === pending) {
            this.pendingSnapshots.delete(monitorId);
          }
        });
      this.pendingSnapshots.set(monitorId, pending);
    }

    return new Promise<Buffer>((resolve, reject) => {
      if (signal.aborted) {
        reject(signal.reason ?? new Error('Aborted'));
        return;
      }
      const onAbort = () => reject(signal.reason ?? new Error('Aborted'));
      signal.addEventListener('abort', onAbort, {once: true});
      pending!.then(
        body => {
          signal.removeEventListener('abort', onAbort);
          resolve(body);
        },
        err => {
          signal.removeEventListener('abort', onAbort);
          reject(err);
        },
      );
    });
  }

  dispose(): void {
    for (const channel of this.channels.values()) {
      if (channel.idleTimer) clearTimeout(channel.idleTimer);
      channel.closed = true;
      channel.controller.abort();
      for (const sub of channel.subscribers.values()) sub.onEnd();
      channel.subscribers.clear();
    }
    this.channels.clear();
    this.snapshots.clear();
    this.pendingSnapshots.clear();
  }

  private storeSnapshot(monitorId: number, body: Buffer): void {
    this.snapshots.delete(monitorId);
    this.snapshots.set(monitorId, {body, storedAt: Date.now()});
    while (this.snapshots.size > this.maxSnapshotCache) {
      const oldest = this.snapshots.keys().next().value;
      if (oldest === undefined) break;
      this.snapshots.delete(oldest);
    }
  }

  private scheduleIdleShutdown(channel: SharedChannel): void {
    if (channel.idleTimer) clearTimeout(channel.idleTimer);
    if (this.idleGraceMs <= 0) {
      this.closeChannel(channel);
      return;
    }
    channel.idleTimer = setTimeout(() => {
      channel.idleTimer = null;
      if (channel.subscribers.size === 0) {
        this.closeChannel(channel);
      }
    }, this.idleGraceMs);
    channel.idleTimer.unref?.();
  }

  private closeChannel(channel: SharedChannel): void {
    if (channel.closed) return;
    channel.closed = true;
    if (channel.idleTimer) {
      clearTimeout(channel.idleTimer);
      channel.idleTimer = null;
    }
    if (this.channels.get(channel.monitorId) === channel) {
      this.channels.delete(channel.monitorId);
    }
    channel.controller.abort();
    for (const sub of channel.subscribers.values()) sub.onEnd();
    channel.subscribers.clear();
  }

  private getOrStartChannel(monitorId: number): SharedChannel {
    const existing = this.channels.get(monitorId);
    if (existing && !existing.closed) return existing;

    const controller = new AbortController();
    let resolveFirst!: (frame: Buffer) => void;
    let rejectFirst!: (error: unknown) => void;
    let firstSettled = false;

    const firstFramePromise = new Promise<Buffer>((resolve, reject) => {
      resolveFirst = frame => {
        if (!firstSettled) {
          firstSettled = true;
          resolve(frame);
        }
      };
      rejectFirst = err => {
        if (!firstSettled) {
          firstSettled = true;
          reject(err);
        }
      };
    });
    // Prevent unhandled rejection when nobody is awaiting firstFramePromise directly.
    firstFramePromise.catch(() => {});

    const channel: SharedChannel = {
      monitorId,
      controller,
      subscribers: new Map(),
      lastFrame: null,
      lastFrameAt: 0,
      firstFramePromise,
      idleTimer: null,
      closed: false,
    };

    this.channels.set(monitorId, channel);

    void (async () => {
      try {
        for await (const frame of this.frameStreamFactory(monitorId, controller.signal)) {
          if (channel.closed || controller.signal.aborted) break;
          channel.lastFrame = frame;
          channel.lastFrameAt = Date.now();
          this.storeSnapshot(monitorId, frame);
          resolveFirst(frame);
          for (const sub of channel.subscribers.values()) {
            sub.onFrame(frame);
          }
        }
        if (!firstSettled) rejectFirst(new Error('No camera frame'));
      } catch (error) {
        if (!channel.closed && !controller.signal.aborted) {
          rejectFirst(error);
          for (const sub of channel.subscribers.values()) {
            sub.onError(error);
          }
        }
      } finally {
        channel.closed = true;
        if (channel.idleTimer) {
          clearTimeout(channel.idleTimer);
          channel.idleTimer = null;
        }
        if (this.channels.get(monitorId) === channel) {
          this.channels.delete(monitorId);
        }
        for (const sub of channel.subscribers.values()) {
          sub.onEnd();
        }
        channel.subscribers.clear();
      }
    })();

    return channel;
  }
}

const globalHub = globalThis as typeof globalThis & {__pantauStreamHub?: UpstreamStreamHub};
export const streamHub = (globalHub.__pantauStreamHub ??= new UpstreamStreamHub());
