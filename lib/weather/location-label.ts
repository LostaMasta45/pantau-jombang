import type {Camera, Position} from '@/lib/catalog';
import {DEFAULT_DISTRICT, distanceKm, inJombang, nearestCameras, villages} from './regions';

export type DistrictCenter = {
  code: string;
  name: string;
  position: Position;
};

/**
 * Approximate administrative center coordinates for all 21 Kecamatan in Kabupaten Jombang.
 * Used for instant, zero-latency, privacy-preserving reverse labeling of GPS or tapped map points.
 */
export const DISTRICT_CENTERS: readonly DistrictCenter[] = [
  {code: '35.17.01', name: 'Perak', position: {lat: -7.5815, lng: 112.1647}},
  {code: '35.17.02', name: 'Gudo', position: {lat: -7.6436, lng: 112.1924}},
  {code: '35.17.03', name: 'Ngoro', position: {lat: -7.6844, lng: 112.2647}},
  {code: '35.17.04', name: 'Bareng', position: {lat: -7.6852, lng: 112.3376}},
  {code: '35.17.05', name: 'Wonosalam', position: {lat: -7.7166, lng: 112.3886}},
  {code: '35.17.06', name: 'Mojoagung', position: {lat: -7.5712, lng: 112.3563}},
  {code: '35.17.07', name: 'Mojowarno', position: {lat: -7.6305, lng: 112.3132}},
  {code: '35.17.08', name: 'Diwek', position: {lat: -7.5966, lng: 112.2389}},
  {code: '35.17.09', name: 'Jombang', position: {lat: -7.5461, lng: 112.2331}},
  {code: '35.17.10', name: 'Peterongan', position: {lat: -7.5469, lng: 112.2756}},
  {code: '35.17.11', name: 'Sumobito', position: {lat: -7.5293, lng: 112.3398}},
  {code: '35.17.12', name: 'Kesamben', position: {lat: -7.4796, lng: 112.3612}},
  {code: '35.17.13', name: 'Tembelang', position: {lat: -7.4959, lng: 112.2484}},
  {code: '35.17.14', name: 'Ploso', position: {lat: -7.4547, lng: 112.2286}},
  {code: '35.17.15', name: 'Plandaan', position: {lat: -7.4369, lng: 112.1642}},
  {code: '35.17.16', name: 'Kabuh', position: {lat: -7.3865, lng: 112.2124}},
  {code: '35.17.17', name: 'Kudu', position: {lat: -7.4328, lng: 112.2882}},
  {code: '35.17.18', name: 'Bandarkedungmulyo', position: {lat: -7.5624, lng: 112.1257}},
  {code: '35.17.19', name: 'Jogoroto', position: {lat: -7.5798, lng: 112.2837}},
  {code: '35.17.20', name: 'Megaluh', position: {lat: -7.4995, lng: 112.1869}},
  {code: '35.17.21', name: 'Ngusikan', position: {lat: -7.4196, lng: 112.3316}},
] as const;

export type PopularSpot = {
  id: string;
  label: string;
  subtitle: string;
  position: Position;
};

export const POPULAR_JOMBANG_SPOTS: readonly PopularSpot[] = [
  {id: 'alun-alun', label: 'Pusat Kota / Alun-Alun', subtitle: 'Kec. Jombang', position: {lat: -7.5461, lng: 112.2331}},
  {id: 'mojoagung', label: 'Mojoagung', subtitle: 'Jalur timur Jombang', position: {lat: -7.5712, lng: 112.3563}},
  {id: 'diwek', label: 'Diwek / Tebuireng', subtitle: 'Selatan kota', position: {lat: -7.5966, lng: 112.2389}},
  {id: 'ploso', label: 'Ploso', subtitle: 'Utara Sungai Brantas', position: {lat: -7.4547, lng: 112.2286}},
  {id: 'ngoro', label: 'Ngoro', subtitle: 'Selatan Jombang', position: {lat: -7.6844, lng: 112.2647}},
  {id: 'wonosalam', label: 'Wonosalam', subtitle: 'Dataran tinggi', position: {lat: -7.7166, lng: 112.3886}},
] as const;

export type PointPlaceInfo = {
  district: DistrictCenter | null;
  districtDistanceKm: number | null;
  areaLabel: string;
  gpsLabel: string;
  nearestCamera: {camera: Camera; distanceKm: number} | null;
};

const districtCenterByCode = new Map(DISTRICT_CENTERS.map(item => [item.code, item]));

export function findNearestDistrict(point: Position): {district: DistrictCenter; distanceKm: number} | null {
  if (!inJombang(point)) return null;
  let best: DistrictCenter = DISTRICT_CENTERS[0];
  let bestDistance = Infinity;
  for (const district of DISTRICT_CENTERS) {
    const dist = distanceKm(point, district.position);
    if (dist < bestDistance) {
      bestDistance = dist;
      best = district;
    }
  }
  return {district: best, distanceKm: bestDistance};
}

/**
 * Picks a guaranteed valid BMKG adm4 village code for a Jombang Kecamatan.
 * Prefers a village whose name matches the district capital (e.g. Desa/Kelurahan Jombang, Diwek, Sumobito),
 * falling back to the first village listed for that Kecamatan in jombang.json.
 */
export function findRepresentativeVillageCode(districtCode: string): string {
  const candidates = villages.filter(item => item.district === districtCode);
  if (!candidates.length) {
    const fallback = villages.find(item => item.district === DEFAULT_DISTRICT) ?? villages[0];
    return fallback.code;
  }
  const districtName = districtCenterByCode.get(districtCode)?.name.toLocaleLowerCase('id') ?? '';
  const exact = candidates.find(item => item.name.toLocaleLowerCase('id') === districtName);
  if (exact) return exact.code;
  const partial = districtName
    ? candidates.find(item => item.name.toLocaleLowerCase('id').includes(districtName))
    : undefined;
  return (partial ?? candidates[0]).code;
}

export function resolveBmkgVillageForPoint(point: Position): string {
  const nearest = findNearestDistrict(point);
  return findRepresentativeVillageCode(nearest?.district.code ?? DEFAULT_DISTRICT);
}

export function describeJombangPoint(point: Position, cameras: Camera[]): PointPlaceInfo {
  const nearestDistrict = findNearestDistrict(point);
  const nearby = nearestCameras(cameras, point)[0] ?? null;

  const districtName = nearestDistrict?.district.name ?? null;
  const areaLabel = districtName ? `Sekitar Kec. ${districtName}` : 'Kabupaten Jombang';
  const gpsLabel = districtName ? `Lokasiku · Kec. ${districtName}` : 'Lokasiku di Jombang';

  return {
    district: nearestDistrict?.district ?? null,
    districtDistanceKm: nearestDistrict?.distanceKm ?? null,
    areaLabel,
    gpsLabel,
    nearestCamera: nearby ? {camera: nearby.camera, distanceKm: nearby.distance} : null,
  };
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km.toLocaleString('id-ID', {maximumFractionDigits: 1})} km`;
}
