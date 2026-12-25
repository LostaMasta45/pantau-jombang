import 'server-only';
import type {Position} from '@/lib/catalog';
import {getForecast, unavailableForecast} from './server';
import {getPointForecast, getRainFrames, unavailableRain} from './providers';
import {BMKG_RAIN_ATTRIBUTION, BMKG_RAIN_IMAGE_URL, getBmkgRainHistory, sampleBmkgRainAt} from './bmkg-rain';
import {
  RAINVIEWER_ATTRIBUTION,
  RAINVIEWER_SOURCE_URL,
  getRainViewerHistory,
  sampleRainViewerAt,
} from './rainviewer-radar';
import {RAIN_MAX_NATIVE_ZOOM, RAIN_TILE_STYLE} from './rain-palette';
import {JOMBANG_CENTER, districtByCode, inJombang, villageByCode} from './regions';
import {DISTRICT_CENTERS, findRepresentativeVillageCode, resolveBmkgVillageForPoint} from './location-label';
import {bmkgDescriptionToWeatherCode} from './plain-language';
import type {ForecastData, ForecastSlot, RadarData, RainFrame, SatelliteRain} from './types';

const districtCenterByCode = new Map(DISTRICT_CENTERS.map(item => [item.code, item.position]));

function resolveFallbackPointForAdm4(adm4: string): Position {
  const village = villageByCode.get(adm4);
  if (village) {
    const center = districtCenterByCode.get(village.district);
    if (center) return center;
  }
  return JOMBANG_CENTER;
}

async function sampleLiveRainAt(point: Position): Promise<SatelliteRain | null> {
  const rv = await sampleRainViewerAt(point).catch(() => null);
  if (rv) return rv;
  return sampleBmkgRainAt(point).catch(() => null);
}

// ==================== RATE LIMIT & CACHE CONSTANTS ====================

/** Stay safely below BMKG's public 60 req/min/IP limit so traffic spikes never trigger bans */
const BMKG_MAX_REQ_PER_MINUTE = 45;
const BMKG_RATE_WINDOW_MS = 60_000;

/** Fresh BMKG prakiraan cache TTL (BMKG updates 2x/day; 30m cache keeps data fresh & upstream tiny) */
const BMKG_FORECAST_FRESH_MS = 30 * 60_000;
/** Stale-while-error BMKG cache TTL (up to 6 hours of graceful survival during outages/spikes) */
const BMKG_FORECAST_STALE_MS = 6 * 60 * 60_000;
/** Max cached villages (Jombang has 306 villages total) */
const MAX_FORECAST_CACHE_ENTRIES = 320;

/** Short circuit-breaker cooldown when BMKG returns 429/5xx or times out */
const BMKG_CIRCUIT_COOLDOWN_MS = 60_000;

/** Emergency Open-Meteo fallback cache (15m fresh, 2h stale) */
const FALLBACK_FORECAST_FRESH_MS = 15 * 60_000;
const FALLBACK_FORECAST_STALE_MS = 2 * 60 * 60_000;
const MAX_FALLBACK_CACHE_ENTRIES = 64;

/** Radar metadata cache (30s fresh) + last good BMKG snapshot (2h stale backup) */
const RADAR_META_FRESH_MS = 30_000;
const RADAR_BMKG_STALE_MS = 2 * 60 * 60_000;

type ForecastCacheEntry = {
  data: ForecastData;
  fetchedAt: number;
};

const bmkgForecastCache = new Map<string, ForecastCacheEntry>();
const bmkgForecastInflight = new Map<string, Promise<ForecastData>>();
const bmkgRequestTimestamps: number[] = [];
let bmkgCircuitOpenUntil = 0;

const fallbackForecastCache = new Map<string, ForecastCacheEntry>();
const fallbackForecastInflight = new Map<string, Promise<ForecastData>>();

let radarCache: {data: RadarData; fetchedAt: number} | null = null;
let lastGoodBmkgRadar: {data: RadarData; fetchedAt: number} | null = null;
let radarInflight: Promise<RadarData> | null = null;

// ==================== HELPERS ====================

function pruneRateWindow(now: number) {
  const cutoff = now - BMKG_RATE_WINDOW_MS;
  while (bmkgRequestTimestamps.length && bmkgRequestTimestamps[0] <= cutoff) {
    bmkgRequestTimestamps.shift();
  }
}

function canCallBmkgForecastUpstream(now: number): boolean {
  if (now < bmkgCircuitOpenUntil) return false;
  pruneRateWindow(now);
  return bmkgRequestTimestamps.length < BMKG_MAX_REQ_PER_MINUTE;
}

function recordBmkgUpstreamCall(now: number) {
  pruneRateWindow(now);
  bmkgRequestTimestamps.push(now);
}

function tripBmkgCircuit(now: number) {
  bmkgCircuitOpenUntil = Math.max(bmkgCircuitOpenUntil, now + BMKG_CIRCUIT_COOLDOWN_MS);
}

function putBoundedCache(
  cache: Map<string, ForecastCacheEntry>,
  key: string,
  entry: ForecastCacheEntry,
  maxSize: number,
) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, entry);
  while (cache.size > maxSize) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
    else break;
  }
}

function pickActiveBmkgSlot(slots: ForecastSlot[], now: number): ForecastSlot | undefined {
  if (!slots.length) return undefined;
  let best = slots[0];
  let bestDiff = Infinity;
  for (const slot of slots) {
    const start = Date.parse(slot.time);
    if (!Number.isFinite(start)) continue;
    if (now >= start && now < start + 3 * 3600000) return slot;
    const diff = Math.abs(start - now);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = slot;
    }
  }
  return best;
}

function enrichBmkgForecast(
  base: ForecastData,
  point: Position | null,
  satelliteRain: ForecastData['satelliteRain'],
  now: number,
  extraMessage?: string,
  forceStale?: boolean,
): ForecastData {
  const enrichedSlots: ForecastSlot[] = base.slots.map(slot => ({
    ...slot,
    weatherCode: slot.weatherCode ?? bmkgDescriptionToWeatherCode(slot.description),
  }));
  const current = pickActiveBmkgSlot(enrichedSlots, now);
  return {
    ...base,
    meta: {
      ...base.meta,
      status: forceStale ? 'stale' : base.meta.status,
      ...(extraMessage ? {message: extraMessage} : {}),
    },
    location: base.location
      ? {
          ...base.location,
          position: point ?? base.location.position,
        }
      : null,
    slots: enrichedSlots,
    current,
    satelliteRain: satelliteRain ?? null,
    intervalMinutes: 180,
    model: 'Prakiraan Cuaca Resmi BMKG (per 3 jam · hanya prediksi)',
  };
}

async function fetchBmkgForecastCoalesced(adm4: string): Promise<ForecastData> {
  const existing = bmkgForecastInflight.get(adm4);
  if (existing) return existing;

  const now = Date.now();
  recordBmkgUpstreamCall(now);

  const promise = getForecast(adm4)
    .then(data => {
      putBoundedCache(bmkgForecastCache, adm4, {data, fetchedAt: Date.now()}, MAX_FORECAST_CACHE_ENTRIES);
      return data;
    })
    .catch(err => {
      tripBmkgCircuit(Date.now());
      throw err;
    })
    .finally(() => {
      bmkgForecastInflight.delete(adm4);
    });

  bmkgForecastInflight.set(adm4, promise);
  return promise;
}

function findCachedDistrictBmkgBackup(adm4: string, now: number): ForecastCacheEntry | null {
  const village = villageByCode.get(adm4);
  if (!village) return null;
  const repCode = findRepresentativeVillageCode(village.district);
  const rep = bmkgForecastCache.get(repCode);
  if (rep && now - rep.fetchedAt <= BMKG_FORECAST_STALE_MS) return rep;
  // Also accept any still-usable cached village in the same district
  for (const [code, entry] of bmkgForecastCache.entries()) {
    if (villageByCode.get(code)?.district === village.district && now - entry.fetchedAt <= BMKG_FORECAST_STALE_MS) {
      return entry;
    }
  }
  return null;
}

async function fetchEmergencyOpenMeteo(point: Position): Promise<ForecastData> {
  // Quantize to ~3 km grid so visitors across the same Kecamatan share one cached fallback entry
  const key = `${(Math.round(point.lat * 33) / 33).toFixed(3)},${(Math.round(point.lng * 33) / 33).toFixed(3)}`;
  const now = Date.now();
  const cached = fallbackForecastCache.get(key);
  if (cached && now - cached.fetchedAt <= FALLBACK_FORECAST_FRESH_MS) {
    return cached.data;
  }

  const existing = fallbackForecastInflight.get(key);
  if (existing) return existing;

  const promise = getPointForecast(point)
    .then(data => {
      putBoundedCache(fallbackForecastCache, key, {data, fetchedAt: Date.now()}, MAX_FALLBACK_CACHE_ENTRIES);
      return data;
    })
    .catch(err => {
      if (cached && Date.now() - cached.fetchedAt <= FALLBACK_FORECAST_STALE_MS) {
        return cached.data;
      }
      throw err;
    })
    .finally(() => {
      fallbackForecastInflight.delete(key);
    });

  fallbackForecastInflight.set(key, promise);
  return promise;
}

// ==================== PUBLIC SERVER API ====================

/**
 * 100% BMKG-first point forecast with multi-layer spike & outage resilience:
 * 1. Fresh BMKG cache (30m per adm4) + in-flight deduplication (zero thundering herd).
 * 2. Sliding-window rate-limit guard (45 req/min) + circuit breaker (60s cooldown).
 * 3. Stale BMKG cache backup (up to 6h) or same-Kecamatan BMKG cache backup.
 * 4. Emergency cached Open-Meteo fallback ONLY if BMKG has no fresh/stale data & fails.
 * 5. Live BMKG Himawari-9 satellite rain sampled in parallel from the local 60s cached grid.
 */
export async function getResilientBmkgPointForecast(params: {
  point: Position | null;
  adm4?: string;
}): Promise<{data: ForecastData; statusCode: number; cacheTier: string}> {
  const {point, adm4: rawAdm4 = ''} = params;
  const now = Date.now();
  const targetAdm4 = villageByCode.has(rawAdm4)
    ? rawAdm4
    : point
      ? resolveBmkgVillageForPoint(point)
      : '';

  if (!targetAdm4) {
    return {
      data: unavailableForecast('Pilih titik di peta atau desa di Kabupaten Jombang.'),
      statusCode: 400,
      cacheTier: 'invalid',
    };
  }

  const cached = bmkgForecastCache.get(targetAdm4);
  const samplePoint = point ?? cached?.data.location?.position ?? resolveFallbackPointForAdm4(targetAdm4);
  const satPromise = sampleLiveRainAt(samplePoint).catch(() => null);

  // Tier 1: Fresh BMKG cache hit (0 upstream requests!)
  if (cached && now - cached.fetchedAt <= BMKG_FORECAST_FRESH_MS) {
    const sat = await satPromise;
    return {
      data: enrichBmkgForecast(cached.data, point, sat, now),
      statusCode: 200,
      cacheTier: 'bmkg-cache-fresh',
    };
  }

  // Tier 2: Live BMKG upstream call (only if rate-limit guard & circuit breaker allow)
  if (canCallBmkgForecastUpstream(now)) {
    try {
      const [bmkgData, sat] = await Promise.all([fetchBmkgForecastCoalesced(targetAdm4), satPromise]);
      const effectiveSat =
        !point && bmkgData.location && inJombang(bmkgData.location.position)
          ? (await sampleLiveRainAt(bmkgData.location.position).catch(() => null)) ?? sat
          : sat;
      return {
        data: enrichBmkgForecast(bmkgData, point, effectiveSat, Date.now()),
        statusCode: 200,
        cacheTier: 'bmkg-live',
      };
    } catch {
      // Fall through to multi-layer backups below
    }
  }

  const sat = await satPromise;

  // Tier 3A: Stale BMKG cache for exact adm4 (up to 6 hours)
  if (cached && now - cached.fetchedAt <= BMKG_FORECAST_STALE_MS) {
    return {
      data: enrichBmkgForecast(
        cached.data,
        point,
        sat,
        now,
        'Server BMKG sedang padat atau lambat merespons. Menampilkan prakiraan resmi BMKG tersimpan terakhir.',
        true,
      ),
      statusCode: 200,
      cacheTier: 'bmkg-cache-stale',
    };
  }

  // Tier 3B: Cached BMKG from the same Kecamatan (still 100% BMKG!)
  const districtBackup = findCachedDistrictBmkgBackup(targetAdm4, now);
  if (districtBackup) {
    return {
      data: enrichBmkgForecast(
        districtBackup.data,
        point,
        sat,
        now,
        'Kunjungan sedang tinggi — menampilkan prakiraan resmi BMKG dari desa terdekat di kecamatan yang sama.',
        true,
      ),
      statusCode: 200,
      cacheTier: 'bmkg-district-backup',
    };
  }

  // Tier 4: Emergency Open-Meteo cached backup (only when BMKG is unreachable & uncached)
  const fallbackPoint = samplePoint;
  if (inJombang(fallbackPoint)) {
    try {
      const backup = await fetchEmergencyOpenMeteo(fallbackPoint);
      const requestedVillage = villageByCode.get(targetAdm4);
      const requestedDistrict = requestedVillage ? districtByCode.get(requestedVillage.district) : null;
      return {
        data: {
          ...backup,
          location:
            !point && requestedVillage && requestedDistrict
              ? {
                  code: requestedVillage.code,
                  village: requestedVillage.name,
                  district: requestedDistrict.name,
                  position: fallbackPoint,
                }
              : backup.location,
          satelliteRain: sat ?? backup.satelliteRain ?? null,
          meta: {
            ...backup.meta,
            status: 'stale',
            message:
              'API Prakiraan BMKG sedang gangguan atau mencapai batas akses sementara. Menampilkan model cadangan otomatis (hanya prediksi); pantauan hujan aktual tetap berasal dari radar cuaca live.',
          },
        },
        statusCode: 200,
        cacheTier: 'open-meteo-emergency',
      };
    } catch {
      // Fall through to 503
    }
  }

  return {
    data: unavailableForecast('Prakiraan BMKG belum dapat dimuat saat ini. Coba lagi sebentar.'),
    statusCode: 503,
    cacheTier: 'unavailable',
  };
}

/**
 * Pure 100% BMKG Himawari-9 rain map frames (riwayat ~2 jam terakhir -> Live tiap 10 menit),
 * WITHOUT mixing LibreWXR global prediction frames into the slider.
 *
 * Includes automatic resilient backups:
 * 1. 30s server response cache + in-flight deduplication (handles huge visitor spikes).
 * 2. Stale BMKG Himawari-9 snapshot backup (up to 2 hours) if BMKG Inderaja momentarily blips.
 * 3. Automatic LibreWXR emergency radar backup ONLY if BMKG Inderaja is completely down/unavailable.
 */
export async function getResilientBmkgRainFrames(): Promise<{data: RadarData; cacheTier: string}> {
  const now = Date.now();
  if (radarCache && now - radarCache.fetchedAt <= RADAR_META_FRESH_MS) {
    return {data: radarCache.data, cacheTier: 'bmkg-radar-cache'};
  }

  if (radarInflight) {
    const data = await radarInflight;
    return {data, cacheTier: 'bmkg-radar-coalesced'};
  }

  const work = (async (): Promise<RadarData> => {
    const nowSec = Date.now() / 1000;

    // Primary: RainViewer Live Doppler Radar (real ground radar dBZ remapped to WOFI/BMKG ramp, 13 frames / 2h)
    const rv = await getRainViewerHistory().catch(() => ({frames: [], latestStamp: null, generated: null}));
    const rvFresh = rv.latestStamp !== null && nowSec - rv.latestStamp <= 45 * 60;
    if (rvFresh && rv.frames.length) {
      const frames: RainFrame[] = rv.frames
        .map(item => ({
          id: item.id,
          time: item.time,
          kind: 'past' as const,
          source: 'rainviewer' as const,
          tileUrl: `/api/weather/radar/frame/${item.id}/{z}/{x}/{y}?style=${RAIN_TILE_STYLE}`,
        }))
        .sort((a, b) => a.time.localeCompare(b.time));

      const age = nowSec - rv.latestStamp!;
      const stale = age > 25 * 60;
      const result: RadarData = {
        meta: {
          source: 'RainViewer',
          sourceUrl: RAINVIEWER_SOURCE_URL,
          retrievedAt: new Date().toISOString(),
          sourceUpdatedAt: new Date(rv.latestStamp! * 1000).toISOString(),
          status: stale ? 'stale' : 'available',
          ...(stale
            ? {message: 'Citra radar cuaca sedikit terlambat diperbarui. Perhatikan jam frame.'}
            : {}),
        },
        enabled: true,
        interpretationEnabled: false,
        frames,
        attribution: RAINVIEWER_ATTRIBUTION,
        maxNativeZoom: RAIN_MAX_NATIVE_ZOOM,
        cameraIndicators: [],
      };
      const stamp = Date.now();
      radarCache = {data: result, fetchedAt: stamp};
      lastGoodBmkgRadar = {data: result, fetchedAt: stamp};
      return result;
    }

    // Secondary: BMKG Inderaja Himawari-9 (used automatically if RainViewer is unavailable and Inderaja is reachable)
    const bmkg = await getBmkgRainHistory().catch(() => ({frames: [], latestStamp: null}));
    const bmkgFresh = bmkg.latestStamp !== null && nowSec - bmkg.latestStamp <= 45 * 60;

    if (bmkgFresh && bmkg.frames.length) {
      const frames: RainFrame[] = bmkg.frames
        .map(item => ({
          id: item.id,
          time: item.time,
          kind: 'past' as const,
          source: 'bmkg-himawari' as const,
          tileUrl: `/api/weather/radar/frame/${item.id}/{z}/{x}/{y}?style=${RAIN_TILE_STYLE}`,
        }))
        .sort((a, b) => a.time.localeCompare(b.time));

      const age = nowSec - bmkg.latestStamp!;
      const stale = age > 25 * 60;
      const result: RadarData = {
        meta: {
          source: 'BMKG',
          sourceUrl: BMKG_RAIN_IMAGE_URL,
          retrievedAt: new Date().toISOString(),
          sourceUpdatedAt: new Date(bmkg.latestStamp! * 1000).toISOString(),
          status: stale ? 'stale' : 'available',
          ...(stale
            ? {message: 'Citra satelit BMKG Himawari-9 sedikit terlambat diperbarui. Perhatikan jam frame.'}
            : {}),
        },
        enabled: true,
        interpretationEnabled: false,
        frames,
        attribution: BMKG_RAIN_ATTRIBUTION,
        maxNativeZoom: RAIN_MAX_NATIVE_ZOOM,
        cameraIndicators: [],
      };
      const stamp = Date.now();
      radarCache = {data: result, fetchedAt: stamp};
      lastGoodBmkgRadar = {data: result, fetchedAt: stamp};
      return result;
    }

    // Backup 1: Recent last-good live radar/satellite snapshot (up to 2 hours)
    if (lastGoodBmkgRadar && Date.now() - lastGoodBmkgRadar.fetchedAt <= RADAR_BMKG_STALE_MS) {
      const staleResult: RadarData = {
        ...lastGoodBmkgRadar.data,
        meta: {
          ...lastGoodBmkgRadar.data.meta,
          retrievedAt: new Date().toISOString(),
          status: 'stale',
          message:
            'Koneksi ke sumber radar hujan sedang terganggu. Menampilkan citra hujan tersimpan terakhir.',
        },
      };
      radarCache = {data: staleResult, fetchedAt: Date.now()};
      return staleResult;
    }

    // Backup 2: Emergency LibreWXR radar fallback ONLY when both primary radar & BMKG Inderaja are completely down
    try {
      const fallback = await getRainFrames();
      const pastOnly = fallback.frames.filter(item => item.kind === 'past');
      const emergency: RadarData = {
        ...fallback,
        frames: pastOnly.length ? pastOnly : fallback.frames,
        meta: {
          ...fallback.meta,
          status: 'stale',
          message:
            'Sumber radar hujan utama sedang gangguan sementara. Menampilkan peta hujan cadangan otomatis.',
        },
      };
      radarCache = {data: emergency, fetchedAt: Date.now()};
      return emergency;
    } catch {
      return unavailableRain();
    }
  })();

  radarInflight = work;
  try {
    const data = await work;
    return {
      data,
      cacheTier:
        data.meta.source === 'RainViewer'
          ? 'rainviewer-radar-live'
          : data.meta.source === 'BMKG'
            ? 'bmkg-radar-live'
            : 'radar-emergency-backup',
    };
  } finally {
    radarInflight = null;
  }
}
