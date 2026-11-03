export type CameraPhase = 'connecting' | 'connected' | 'unavailable' | 'paused';
export type AnalyticsEvent = {
  id: string;
  kind: 'page_view' | 'heartbeat' | 'camera_open' | 'camera_status';
  path: '/' | '/pantau';
  cameraId?: number;
  status?: CameraPhase;
};
export type CollectionStatus = {enabled: boolean; reason: 'active' | 'local' | 'preview' | 'disabled' | 'unconfigured' | 'development' | 'insecure'};
export type PublicStats = {online: number; today: number; visits: number; updatedAt: string; startedAt: string | null; collection?: CollectionStatus};
export type Activity = {visitor: string; path: string; cameraId: number | null; status: CameraPhase | null; lastSeen: string};
export type DailyStats = {day: string; visitors: number; visits: number; pageviews: number};
export type CameraStats = {cameraId: number; opens: number; connections: number; failures: number; status: CameraPhase | null; observedAt: string | null};
export type AdminSummary = {stats: PublicStats; daily: DailyStats[]; activity: Activity[]; cameras: CameraStats[]};
export type VisitorLocation = {visitor: string; lat: number; lng: number; accuracy: number; capturedAt: string; online: boolean};
