import type {Position} from '../catalog';

export type LocationFix = Position & {accuracy: number; timestamp: number};
export const PRECISE_LOCATION_METERS = 100;
export const LOCATION_FRESH_MS = 120_000;
export const LOCATION_REFRESH_MS = 45_000;
const MAX_INCOMING_AGE_MS = 30_000;

export function readDeviceFix(position: {coords: {latitude: number; longitude: number; accuracy: number}; timestamp: number}, now = Date.now()): LocationFix | null {
  const {latitude: lat, longitude: lng, accuracy} = position.coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 ||
    !Number.isFinite(accuracy) || accuracy <= 0 || !Number.isFinite(position.timestamp) ||
    now - position.timestamp > MAX_INCOMING_AGE_MS || position.timestamp - now > 5000) return null;
  return {lat, lng, accuracy, timestamp: position.timestamp};
}

export function locationDistance(a: Position, b: Position) {
  const rad = Math.PI / 180;
  const value = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(value)));
}

/** Keep a recent better fix when a coarse network fix would make the marker jump. */
export function chooseDeviceFix(previous: LocationFix | null, incoming: LocationFix, now = Date.now()): LocationFix {
  if (!previous) return incoming;
  if (previous.timestamp > incoming.timestamp) return previous;
  if (now - previous.timestamp <= LOCATION_REFRESH_MS && incoming.accuracy > previous.accuracy * 1.5 &&
    locationDistance(previous, incoming) <= incoming.accuracy) return previous;
  return incoming;
}

export function freshDeviceFix(fix: LocationFix | null, now = Date.now()) {
  return !!fix && now - fix.timestamp <= LOCATION_FRESH_MS;
}
