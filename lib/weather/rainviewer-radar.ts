import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {gunzipSync, gzipSync} from 'node:zlib';
import sharp from 'sharp';
import {healthDirectory} from '../health/store';
import type {Position} from '../catalog';
import type {SatelliteRain, SatelliteRainLevel} from './types';

export const RAINVIEWER_MAPS_URL = 'https://api.rainviewer.com/public/weather-maps.json';
export const RAINVIEWER_SOURCE_URL = 'https://www.rainviewer.com/';
export const RAINVIEWER_ATTRIBUTION = 'RainViewer · Radar Cuaca Doppler Live Jawa Timur';

const POLITE_USER_AGENT = 'Pantau-Jombang/1.0 (+https://pantaujombang.web.id)';
const PNG_MAGIC = '89504e470d0a1a0a';
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==',
  'base64',
);

// RainViewer free public tier serves native 512x512 tiles up to z=7 (effective z=8 @ 256px, ~606 m/px).
// A 2x2 grid of z=7 tiles covers ALL of Jawa Timur + Madura + Bawean + border areas:
// x in [103, 104], y in [66, 67].
const NATIVE_Z = 7;
const NATIVE_N = 1 << NATIVE_Z; // 128
const NATIVE_TILE_PX = 512;
const WORLD_PX = NATIVE_N * NATIVE_TILE_PX; // 65536
const BASE_TILE_X = 103;
const BASE_TILE_Y = 66;
const TILE_OX = BASE_TILE_X * NATIVE_TILE_PX; // 52736
const TILE_OY = BASE_TILE_Y * NATIVE_TILE_PX; // 33792

// Crop box in z=7 @ 512px world coordinates covering FULL JAWA TIMUR:
// lng 110.48E..115.30E (Pacitan/Ngawi to Banyuwangi/Sumenep), lat -5.64S..-9.12S (Bawean to South Coast).
const CROP_X = 52880;
const CROP_Y = 33796;
const CROP_W = 878;
const CROP_H = 636;

const MAX_ARCHIVE_FRAMES = 14;
const MAX_ARCHIVE_AGE_SEC = 3 * 3600;
const META_FRESH_MS = 30_000;
const RADAR_DISK_DIR = path.join(healthDirectory, 'rainviewer-radar');

export type RainViewerFrameMeta = {
  id: string;
  stamp: number;
  time: string;
  path: string;
};

type CachedGrid = {
  stamp: number;
  time: string;
  dbz: Uint8Array;
};

type MetaCache = {
  host: string;
  generated: number;
  frames: RainViewerFrameMeta[];
  fetchedAt: number;
};

let metaCache: MetaCache | null = null;
let metaInflight: Promise<MetaCache | null> | null = null;
const framePaths = new Map<number, {host: string; path: string}>();
const gridCache = new Map<number, CachedGrid>();
const gridInflight = new Map<number, Promise<CachedGrid | null>>();

function lngToCropX(lng: number): number {
  return ((lng + 180) / 360) * WORLD_PX - CROP_X;
}

function latToCropY(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * WORLD_PX - CROP_Y;
}

/**
 * Decodes RainViewer Universal Blue (scheme 2, unsmoothed 0_0) RGBA pixels back to
 * radar reflectivity in dBZ (0..65) using RainViewer's official color-schemes table.
 */
function decodeRainViewerDbz(r: number, g: number, b: number, a: number): number {
  if (a < 40) return 0;
  // Extreme hail / >65 dBZ (#ffffff)
  if (r >= 245 && g >= 245 && b >= 245 && a >= 240) return 65;
  // Severe storm / hail 55..64 dBZ (#ffaaff -> #ff4eff)
  if (r >= 235 && b >= 235 && g <= 185) {
    return 55 + Math.round(((170 - Math.min(170, Math.max(78, g))) / 92) * 9);
  }
  // Very heavy / storm 45..54 dBZ (#ff4400 -> #c10000 -> #5d0000)
  if (r >= 80 && g <= 80 && b <= 25) {
    if (r >= 200) {
      return 45 + Math.round(((68 - Math.min(68, Math.max(0, g))) / 68) * 5);
    }
    return 50 + Math.round(((193 - Math.min(193, Math.max(93, r))) / 100) * 4);
  }
  // Heavy 35..44 dBZ (#ffee00 -> #ffaa00 -> #ff8100)
  if (r >= 235 && g >= 115 && b <= 35) {
    if (g >= 170) return 35 + Math.round(((238 - Math.min(238, g)) / 68) * 5);
    return 40 + Math.round(((170 - Math.max(129, g)) / 41) * 4);
  }
  // Light to moderate 15..34 dBZ (#88ddee -> #00a3e0 -> #0077aa -> #005588 -> #004768)
  if (b >= 95 && b > r + 20) {
    if (r >= 15) {
      return 15 + Math.round(((136 - Math.min(136, r)) / 136) * 5);
    }
    if (g >= 119) return 20 + Math.round(((163 - Math.min(163, g)) / 44) * 5);
    if (g >= 85) return 25 + Math.round(((119 - g) / 34) * 5);
    return 30 + Math.round(((85 - Math.max(71, g)) / 14) * 4);
  }
  // Trace / cloud mist 5..14 dBZ (#92887164 .. #ded097be)
  if (a >= 90 && r >= 130 && g >= 120 && b >= 100 && r >= g && g >= b) {
    return a >= 145 ? 10 : 5;
  }
  return 0;
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

/**
 * WOFI BMKG-aligned Doppler radar color ramp for continuous dBZ reflectivity:
 * - <11.5 dBZ: transparent (suppresses non-raining ground clutter/haze)
 * - 12..27 dBZ: Green (Gerimis - Hujan Ringan: #4ade80 -> #16a34a)
 * - 27..34 dBZ: Green -> Yellow (Hujan Sedang - Mulai Deras: #16a34a -> #facc15)
 * - 34..41 dBZ: Yellow -> Orange (Hujan Deras / Lebat: #facc15 -> #f97316)
 * - 41..54 dBZ: Orange -> Red -> Deep Red (Sangat Lebat / Badai: #f97316 -> #ef4444 -> #b91c1c)
 * - 54+   dBZ: Deep Red -> Violet-Crimson (#b91c1c -> #9333ea)
 */
function colorForDbz(dbz: number): [number, number, number, number] {
  if (dbz < 9.5) return [0, 0, 0, 0];
  if (dbz < 18) {
    const t = (dbz - 9.5) / 8.5;
    return [lerp(74, 34, t), lerp(222, 197, t), lerp(128, 94, t), lerp(48, 170, t)];
  }
  if (dbz < 27) {
    const t = (dbz - 18) / 9;
    return [lerp(34, 22, t), lerp(197, 163, t), lerp(94, 74, t), lerp(165, 205, t)];
  }
  if (dbz < 34) {
    const t = (dbz - 27) / 7;
    return [lerp(22, 250, t), lerp(163, 204, t), lerp(74, 21, t), lerp(205, 226, t)];
  }
  if (dbz < 41) {
    const t = (dbz - 34) / 7;
    return [lerp(250, 249, t), lerp(204, 115, t), lerp(21, 22, t), lerp(226, 238, t)];
  }
  if (dbz < 47) {
    const t = (dbz - 41) / 6;
    return [lerp(249, 239, t), lerp(115, 58, t), lerp(22, 58, t), lerp(238, 246, t)];
  }
  if (dbz < 54) {
    const t = (dbz - 47) / 7;
    return [lerp(239, 185, t), lerp(58, 20, t), lerp(58, 28, t), lerp(246, 252, t)];
  }
  const t = Math.min(1, (dbz - 54) / 10);
  return [lerp(185, 147, t), lerp(20, 51, t), lerp(28, 234, t), 252];
}

function rememberGrid(stamp: number, dbz: Uint8Array) {
  gridCache.set(stamp, {stamp, time: new Date(stamp * 1000).toISOString(), dbz});
  if (gridCache.size > MAX_ARCHIVE_FRAMES + 4) {
    const sorted = [...gridCache.keys()].sort((a, b) => a - b);
    while (sorted.length > MAX_ARCHIVE_FRAMES + 2) {
      const oldest = sorted.shift()!;
      gridCache.delete(oldest);
    }
  }
}

async function persistGrid(stamp: number, dbz: Uint8Array) {
  try {
    await fs.mkdir(RADAR_DISK_DIR, {recursive: true});
    const target = path.join(RADAR_DISK_DIR, `${stamp}-jatim.bin.gz`);
    const exists = await fs.access(target).then(() => true, () => false);
    if (!exists) {
      const compressed = gzipSync(dbz, {level: 6});
      const temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
      try {
        await fs.writeFile(temp, compressed, {flag: 'wx'});
        await fs.rename(temp, target);
      } finally {
        await fs.unlink(temp).catch(() => {});
      }
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const entries = await fs.readdir(RADAR_DISK_DIR).catch(() => []);
    const parsed = entries
      .map(name => ({name, match: /^(\d{10})(?:-jatim)?\.bin\.gz$/.exec(name)}))
      .filter((item): item is {name: string; match: RegExpExecArray} => !!item.match)
      .map(item => ({name: item.name, stamp: Number(item.match[1]), isJatim: item.name.endsWith('-jatim.bin.gz')}))
      .sort((a, b) => a.stamp - b.stamp);

    const cutoff = nowSec - MAX_ARCHIVE_AGE_SEC;
    const toRemove: string[] = [];
    const keptJatim: Array<{name: string; stamp: number}> = [];
    for (const item of parsed) {
      if (!item.isJatim || item.stamp < cutoff) toRemove.push(item.name);
      else keptJatim.push(item);
    }
    while (keptJatim.length > MAX_ARCHIVE_FRAMES + 2) {
      toRemove.push(keptJatim.shift()!.name);
    }
    await Promise.all(
      toRemove.map(name => fs.unlink(path.join(RADAR_DISK_DIR, name)).catch(() => {})),
    );
  } catch {
    // Disk cache is best-effort.
  }
}

async function loadGridFromDisk(stamp: number): Promise<CachedGrid | null> {
  try {
    const raw = await fs.readFile(path.join(RADAR_DISK_DIR, `${stamp}-jatim.bin.gz`));
    const unpacked = gunzipSync(raw);
    if (unpacked.byteLength !== CROP_W * CROP_H) return null;
    const dbz = new Uint8Array(unpacked.buffer, unpacked.byteOffset, unpacked.byteLength);
    rememberGrid(stamp, dbz);
    return gridCache.get(stamp) || null;
  } catch {
    return null;
  }
}

async function fetchMeta(force = false): Promise<MetaCache | null> {
  const now = Date.now();
  if (!force && metaCache && now - metaCache.fetchedAt < META_FRESH_MS) {
    return metaCache;
  }
  if (metaInflight) return metaInflight;

  metaInflight = (async (): Promise<MetaCache | null> => {
    try {
      const response = await fetch(RAINVIEWER_MAPS_URL, {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(7_000),
        headers: {Accept: 'application/json', 'User-Agent': POLITE_USER_AGENT},
      });
      if (!response.ok) return metaCache;
      const body = (await response.json()) as {
        host?: unknown;
        generated?: unknown;
        radar?: {past?: Array<{time?: unknown; path?: unknown}>};
      };
      const host = typeof body.host === 'string' && body.host.startsWith('https://') ? body.host : null;
      const generated = typeof body.generated === 'number' && Number.isFinite(body.generated) ? body.generated : null;
      const past = Array.isArray(body.radar?.past) ? body.radar.past : [];
      if (!host || !generated || !past.length) return metaCache;

      const nowSec = Math.floor(Date.now() / 1000);
      const frames: RainViewerFrameMeta[] = [];
      for (const item of past) {
        const stamp = typeof item.time === 'number' && Number.isInteger(item.time) ? item.time : null;
        const framePath = typeof item.path === 'string' && /^\/v2\/radar\/[A-Za-z0-9_-]+$/.test(item.path) ? item.path : null;
        if (!stamp || !framePath) continue;
        if (stamp < nowSec - MAX_ARCHIVE_AGE_SEC || stamp > nowSec + 300) continue;
        framePaths.set(stamp, {host, path: framePath});
        frames.push({
          id: `rv-${stamp}`,
          stamp,
          time: new Date(stamp * 1000).toISOString(),
          path: framePath,
        });
      }
      frames.sort((a, b) => a.stamp - b.stamp);
      const trimmed = frames.slice(-MAX_ARCHIVE_FRAMES);
      if (!trimmed.length) return metaCache;

      // Prune stale framePaths entries
      const cutoff = nowSec - MAX_ARCHIVE_AGE_SEC;
      for (const key of framePaths.keys()) {
        if (key < cutoff) framePaths.delete(key);
      }

      metaCache = {host, generated, frames: trimmed, fetchedAt: Date.now()};
      return metaCache;
    } catch {
      return metaCache;
    } finally {
      metaInflight = null;
    }
  })();

  return metaInflight;
}

async function fetchNativeTilePng(url: string): Promise<Buffer> {
  const response = await fetch(url, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
    headers: {Accept: 'image/png', 'User-Agent': POLITE_USER_AGENT},
  });
  if (!response.ok) throw new Error(`RainViewer tile HTTP ${response.status}`);
  const buf = Buffer.from(await response.arrayBuffer());
  if (buf.length < 8 || buf.subarray(0, 8).toString('hex') !== PNG_MAGIC) {
    throw new Error('Invalid RainViewer PNG');
  }
  return buf;
}

async function loadRainViewerGrid(stamp: number): Promise<CachedGrid | null> {
  const cached = gridCache.get(stamp);
  if (cached) return cached;

  const fromDisk = await loadGridFromDisk(stamp);
  if (fromDisk) return fromDisk;

  const inflight = gridInflight.get(stamp);
  if (inflight) return inflight;

  const work = (async (): Promise<CachedGrid | null> => {
    try {
      let info = framePaths.get(stamp);
      if (!info) {
        await fetchMeta(true);
        info = framePaths.get(stamp);
      }
      if (!info) return null;

      // Fetch the 2x2 native z=7 tiles covering ALL of Jawa Timur + Madura + Bawean in parallel.
      const urlTL = `${info.host}${info.path}/${NATIVE_TILE_PX}/${NATIVE_Z}/${BASE_TILE_X}/${BASE_TILE_Y}/2/0_0.png`;
      const urlTR = `${info.host}${info.path}/${NATIVE_TILE_PX}/${NATIVE_Z}/${BASE_TILE_X + 1}/${BASE_TILE_Y}/2/0_0.png`;
      const urlBL = `${info.host}${info.path}/${NATIVE_TILE_PX}/${NATIVE_Z}/${BASE_TILE_X}/${BASE_TILE_Y + 1}/2/0_0.png`;
      const urlBR = `${info.host}${info.path}/${NATIVE_TILE_PX}/${NATIVE_Z}/${BASE_TILE_X + 1}/${BASE_TILE_Y + 1}/2/0_0.png`;
      const [pngTL, pngTR, pngBL, pngBR] = await Promise.all([
        fetchNativeTilePng(urlTL),
        fetchNativeTilePng(urlTR),
        fetchNativeTilePng(urlBL),
        fetchNativeTilePng(urlBR),
      ]);

      const [rawTL, rawTR, rawBL, rawBR] = await Promise.all([
        sharp(pngTL).ensureAlpha().raw().toBuffer({resolveWithObject: true}),
        sharp(pngTR).ensureAlpha().raw().toBuffer({resolveWithObject: true}),
        sharp(pngBL).ensureAlpha().raw().toBuffer({resolveWithObject: true}),
        sharp(pngBR).ensureAlpha().raw().toBuffer({resolveWithObject: true}),
      ]);
      for (const raw of [rawTL, rawTR, rawBL, rawBR]) {
        if (raw.info.width !== NATIVE_TILE_PX || raw.info.height !== NATIVE_TILE_PX) {
          return null;
        }
      }

      const dbz = new Uint8Array(CROP_W * CROP_H);
      for (let y = 0; y < CROP_H; y++) {
        const ty = CROP_Y - TILE_OY + y;
        const isBottom = ty >= NATIVE_TILE_PX;
        const ly = isBottom ? ty - NATIVE_TILE_PX : ty;
        const rowOff = y * CROP_W;
        for (let x = 0; x < CROP_W; x++) {
          const tx = CROP_X - TILE_OX + x;
          const isRight = tx >= NATIVE_TILE_PX;
          const lx = isRight ? tx - NATIVE_TILE_PX : tx;
          const src = isBottom
            ? isRight
              ? rawBR.data
              : rawBL.data
            : isRight
              ? rawTR.data
              : rawTL.data;
          const idx = (ly * NATIVE_TILE_PX + lx) * 4;
          dbz[rowOff + x] = decodeRainViewerDbz(src[idx], src[idx + 1], src[idx + 2], src[idx + 3]);
        }
      }

      rememberGrid(stamp, dbz);
      void persistGrid(stamp, dbz);
      return gridCache.get(stamp) || null;
    } catch {
      return null;
    } finally {
      gridInflight.delete(stamp);
    }
  })();

  gridInflight.set(stamp, work);
  return work;
}

export async function getRainViewerHistory(): Promise<{
  frames: RainViewerFrameMeta[];
  latestStamp: number | null;
  generated: number | null;
}> {
  const meta = await fetchMeta(false);
  if (!meta || !meta.frames.length) {
    return {frames: [], latestStamp: null, generated: null};
  }
  const latest = meta.frames[meta.frames.length - 1];
  // Warm the latest frame grid in background/parallel so first map render & point sampling are instant.
  void loadRainViewerGrid(latest.stamp);
  return {
    frames: meta.frames,
    latestStamp: latest.stamp,
    generated: meta.generated,
  };
}

export async function refreshRainViewerLatest(): Promise<number | null> {
  const meta = await fetchMeta(true);
  if (!meta || !meta.frames.length) return null;
  const latest = meta.frames[meta.frames.length - 1];
  const grid = await loadRainViewerGrid(latest.stamp);
  return grid ? latest.stamp : null;
}

export async function renderRainViewerTile(
  frameId: string,
  z: number,
  x: number,
  y: number,
): Promise<Buffer | null> {
  const match = /^rv-(\d{10})$/.exec(frameId);
  if (!match) return null;
  const stamp = Number(match[1]);
  const entry = await loadRainViewerGrid(stamp);
  if (!entry) return null;

  const {dbz} = entry;
  const size = 256;
  const n = 2 ** z;

  const cxArr = new Float64Array(size);
  const cyArr = new Float64Array(size);

  let minCx = Infinity;
  let maxCx = -Infinity;
  for (let px = 0; px < size; px++) {
    const cx = ((x + (px + 0.5) / size) / n) * WORLD_PX - CROP_X;
    cxArr[px] = cx;
    if (cx < minCx) minCx = cx;
    if (cx > maxCx) maxCx = cx;
  }

  let minCy = Infinity;
  let maxCy = -Infinity;
  for (let py = 0; py < size; py++) {
    const cy = ((y + (py + 0.5) / size) / n) * WORLD_PX - CROP_Y;
    cyArr[py] = cy;
    if (cy < minCy) minCy = cy;
    if (cy > maxCy) maxCy = cy;
  }

  if (maxCx < 0 || minCx >= CROP_W - 1 || maxCy < 0 || minCy >= CROP_H - 1) {
    return TRANSPARENT_PNG;
  }

  const rgba = Buffer.allocUnsafe(size * size * 4);
  let hasPaint = false;

  for (let py = 0; py < size; py++) {
    const cy = cyArr[py];
    const rowOut = py * size * 4;
    if (cy < 0 || cy >= CROP_H - 1) {
      rgba.fill(0, rowOut, rowOut + size * 4);
      continue;
    }
    const y0 = Math.floor(cy);
    const fy = cy - y0;
    const fy1 = 1 - fy;
    const r0 = y0 * CROP_W;
    const r1 = (y0 + 1) * CROP_W;

    for (let px = 0; px < size; px++) {
      const cx = cxArr[px];
      const out = rowOut + px * 4;
      if (cx < 0 || cx >= CROP_W - 1) {
        rgba[out] = 0;
        rgba[out + 1] = 0;
        rgba[out + 2] = 0;
        rgba[out + 3] = 0;
        continue;
      }
      const x0 = Math.floor(cx);
      const fx = cx - x0;
      const fx1 = 1 - fx;

      const v00 = dbz[r0 + x0];
      const v10 = dbz[r0 + x0 + 1];
      const v01 = dbz[r1 + x0];
      const v11 = dbz[r1 + x0 + 1];

      if (v00 < 10 && v10 < 10 && v01 < 10 && v11 < 10) {
        rgba[out] = 0;
        rgba[out + 1] = 0;
        rgba[out + 2] = 0;
        rgba[out + 3] = 0;
        continue;
      }

      const val = v00 * fx1 * fy1 + v10 * fx * fy1 + v01 * fx1 * fy + v11 * fx * fy;
      const [r, g, b, a] = colorForDbz(val);
      rgba[out] = r;
      rgba[out + 1] = g;
      rgba[out + 2] = b;
      rgba[out + 3] = a;
      if (a > 0) hasPaint = true;
    }
  }

  if (!hasPaint) return TRANSPARENT_PNG;

  return sharp(rgba, {raw: {width: size, height: size, channels: 4}})
    .png({compressionLevel: 6})
    .toBuffer();
}

function levelForDbz(val: number): SatelliteRainLevel {
  if (val >= 43) return 'very-heavy';
  if (val >= 35) return 'heavy';
  if (val >= 27) return 'moderate';
  if (val >= 15) return 'light';
  return 'none';
}

const ACTIVE_LEVEL_LABEL: Record<SatelliteRainLevel, string> = {
  none: 'Tidak tampak inti hujan',
  light: 'Gerimis – hujan ringan',
  moderate: 'Hujan sedang – mulai deras',
  heavy: 'Hujan lebat / deras',
  'very-heavy': 'Hujan sangat lebat / badai',
};

const SHORT_LEVEL_LABEL: Record<SatelliteRainLevel, string> = {
  none: 'cerah/berawan',
  light: 'ringan',
  moderate: 'sedang',
  heavy: 'deras / lebat',
  'very-heavy': 'sangat lebat / badai',
};

export async function sampleRainViewerAt(point: Position): Promise<SatelliteRain | null> {
  const history = await getRainViewerHistory();
  if (!history.latestStamp) return null;
  if (Date.now() - history.latestStamp * 1000 > 45 * 60_000) return null;

  const entry = await loadRainViewerGrid(history.latestStamp);
  if (!entry) return null;

  const fx = lngToCropX(point.lng);
  const fy = latToCropY(point.lat);
  const cx = Math.round(fx);
  const cy = Math.round(fy);
  if (cx < 0 || cx >= CROP_W || cy < 0 || cy >= CROP_H) return null;

  const {dbz} = entry;
  // Exact point + immediate 1px (~600m) check to handle sharp storm boundaries steadily.
  let atPoint = dbz[cy * CROP_W + cx];
  let immediateMax = atPoint;
  let immediateHits = 0;
  for (let dy = -1; dy <= 1; dy++) {
    const ny = cy + dy;
    if (ny < 0 || ny >= CROP_H) continue;
    for (let dx = -1; dx <= 1; dx++) {
      const nx = cx + dx;
      if (nx < 0 || nx >= CROP_W) continue;
      const v = dbz[ny * CROP_W + nx];
      if (v >= 15) {
        immediateHits++;
        if (v > immediateMax) immediateMax = v;
      }
    }
  }
  if (atPoint < 15 && immediateHits >= 3) {
    atPoint = immediateMax;
  }

  // Max reflectivity within ~3.6 km radius (6 px at ~606 m/px)
  let nearbyMax = atPoint;
  const radius = 6;
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    const ny = cy + dy;
    if (ny < 0 || ny >= CROP_H) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const nx = cx + dx;
      if (nx < 0 || nx >= CROP_W) continue;
      const v = dbz[ny * CROP_W + nx];
      if (v > nearbyMax) nearbyMax = v;
    }
  }

  // If trace 10 dBZ sits right next to an active rain cell (>=20 dBZ within 3.6 km), treat as light drizzle.
  if (atPoint >= 10 && atPoint < 15 && nearbyMax >= 20) {
    atPoint = 15;
  }

  const level = levelForDbz(atPoint);
  const nearbyLevel = levelForDbz(nearbyMax);

  let label: string;
  let detail: string;
  if (level !== 'none') {
    label = ACTIVE_LEVEL_LABEL[level];
    detail =
      nearbyMax >= atPoint + 8 && nearbyLevel !== level
        ? `Terdeteksi di titik ini (${atPoint} dBZ, hingga ${SHORT_LEVEL_LABEL[nearbyLevel]} dalam radius ~3,5 km).`
        : `Terdeteksi langsung pada radar cuaca aktual (${atPoint} dBZ).`;
  } else if (nearbyLevel !== 'none') {
    label = `Hujan ${SHORT_LEVEL_LABEL[nearbyLevel]} di sekitar`;
    detail = `Inti hujan aktif (${nearbyMax} dBZ) terdeteksi dalam radius ~3,5 km dari titik ini pada radar cuaca aktual.`;
  } else if (atPoint >= 5 || nearbyMax >= 10) {
    label = 'Berawan / potensi gerimis tipis';
    detail = 'Radar cuaca mendeteksi tutupan awan tipis tanpa inti hujan aktif di peta.';
  } else {
    label = 'Tidak tampak awan hujan';
    detail = 'Radar cuaca aktual tidak mendeteksi inti hujan dalam radius ~3,5 km.';
  }

  return {
    level,
    nearbyLevel,
    label,
    detail,
    observedAt: entry.time,
    source: 'Radar Cuaca Live',
    sourceUrl: RAINVIEWER_SOURCE_URL,
  };
}
