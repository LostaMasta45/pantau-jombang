export type CameraHealth={status:'connected'|'unavailable';checkedAt:number};
export type CameraHealthMap=Record<number,CameraHealth>;
export const CAMERA_HEALTH_TTL=90_000;
