/** Shared contract: a received JPEG does not prove its capture time. */
export type Availability = 'unknown' | 'connected' | 'rechecking' | 'unavailable';
export type Freshness = 'unverified' | 'changed' | 'suspected-frozen' | 'delayed';
export type HealthReason = 'timeout' | 'invalid-image' | 'placeholder' | 'camera' | 'connection' | 'authentication' | 'tls' | null;
export type CameraHealth = {
  status: Availability; freshness: Freshness; checkedAt: number; lastValidAt: number | null;
  lastChangedAt: number | null; frameAt: number | null; reason: HealthReason;
  stale: boolean; failures: number; responseMs: number | null;
  evidence: {samples: number; since: number | null; comparedAt: number | null; hashDistance: number | null; pixelDifference: number | null};
};
export type CameraHealthMap = Record<number, CameraHealth>;
export type SourceHealth = {state: 'unknown' | 'ready' | 'interrupted'; reason: HealthReason; since: number; retryAt: number | null};
export type WorkerHealth = {pid: number; startedAt: number; heartbeat: number; queue: number; memoryBytes: number; cpuPercent: number; storageBytes: number; sourceResponseMs: number | null};
export type SampleRatio = {total: number; successful: number};
export type HealthAggregate = {day: SampleRatio; week: SampleRatio};
export type HealthEvent = {at: number; cameraId: number | null; status: Availability; freshness: Freshness; reason: HealthReason; ok: boolean; responseMs: number; previous?: Availability; hash?: string; evidence?: CameraHealth['evidence']; sourceState?: SourceHealth['state']};
export type LiveCheck = {cameraId: number; checkedAt: number; frames: number; changed: boolean | null; firstFrameMs: number | null};
export type HealthSnapshot = {version: 1; updatedAt: number; cameras: CameraHealthMap; source: SourceHealth; sourceHistory?: HealthEvent[]; worker: WorkerHealth | null; aggregates: Record<number, HealthAggregate>; liveCheck?: LiveCheck};
export type PublicHealth = {cameras: CameraHealthMap; source: SourceHealth; workerState: 'not-started' | 'running' | 'stopped'; updatedAt: number; dataOrigin?: 'production'; liveCheck?: LiveCheck};
export const CAMERA_HEALTH_TTL = 30_000;
export const HEALTH_STALE_MS = 35 * 60_000;
export const availabilityLabels: Record<Availability, string> = {unknown: 'Belum diketahui', connected: 'Tersambung', rechecking: 'Sedang diperiksa ulang', unavailable: 'Tidak tersambung'};
export const freshnessLabels: Record<Freshness, string> = {unverified: 'Belum terverifikasi', changed: 'Perubahan visual terdeteksi', 'suspected-frozen': 'Diduga macet', delayed: 'Terlambat'};
export function unknownHealth(): CameraHealth {
  return {status: 'unknown', freshness: 'unverified', checkedAt: 0, lastValidAt: null, lastChangedAt: null, frameAt: null, reason: null, stale: true, failures: 0, responseMs: null, evidence: {samples: 0, since: null, comparedAt: null, hashDistance: null, pixelDifference: null}};
}
export function healthLabel(health?: CameraHealth) {
  if (!health || health.stale || health.status === 'unknown') return 'Belum terverifikasi';
  if (health.status !== 'connected') return availabilityLabels[health.status];
  return health.freshness === 'suspected-frozen' || health.freshness === 'delayed' ? freshnessLabels[health.freshness] : availabilityLabels.connected;
}
export function healthProblem(health?: CameraHealth) {
  return !!health && !health.stale && (health.status === 'unavailable' || health.status === 'rechecking' || health.freshness === 'suspected-frozen' || health.freshness === 'delayed');
}
export const healthFilters = ['Semua', 'Tersambung', 'Tidak tersambung', 'Diduga macet', 'Belum terverifikasi'] as const;
export type HealthFilter = typeof healthFilters[number];
export function matchesHealth(health: CameraHealth | undefined, filter: HealthFilter) {
  if (filter === 'Semua') return true;
  if (filter === 'Belum terverifikasi') return !health || health.stale || health.status === 'unknown' || health.freshness === 'unverified';
  if (!health || health.stale) return false;
  return filter === 'Tersambung' ? health.status === 'connected' : filter === 'Tidak tersambung' ? health.status === 'unavailable' : health.freshness === 'suspected-frozen';
}
export function checkedAgo(at: number, now = Date.now()) {
  if (!at) return 'Belum diperiksa';
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes >= 1440) return `Diperiksa ${Math.floor(minutes / 1440)} hari lalu`;
  if (minutes >= 60) return `Diperiksa ${Math.floor(minutes / 60)} jam lalu`;
  return minutes < 1 ? 'Diperiksa baru saja' : `Diperiksa ${minutes} menit lalu`;
}
