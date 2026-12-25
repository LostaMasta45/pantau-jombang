import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {gunzipSync, gzipSync} from 'node:zlib';
import sharp from 'sharp';
import {healthDirectory} from '../health/store';
import type {Position} from '../catalog';
import type {SatelliteRain, SatelliteRainLevel} from './types';

export const BMKG_RAIN_IMAGE_URL = 'https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Jatim.png';
export const BMKG_WOFI_URL = 'https://stamet-juanda.bmkg.go.id/radar/';
export const BMKG_RAIN_ATTRIBUTION = 'BMKG Inderaja · Satelit Himawari-9 Potensi Hujan Jatim';

// Verified equirectangular mapping of H08_RP_Jatim.png (1543x1372):
// 112.5E -> x=685.5, 114.5E -> x=1369.5, -7.5S -> y=685.5 => 342.0 px/deg.
const REF_LNG = 112.5;
const REF_LAT = -7.5;
const REF_X = 685.5;
const REF_Y = 685.5;
const PX_PER_DEG = 342.0;

// Generous crop around Kabupaten Jombang (lng ~110.8..113.8, lat ~-8.8..-6.2),
// staying completely inside the map area and avoiding BMKG's top banner & right legend.
const CROP_X = 104;
const CROP_Y = 240;
const CROP_W = 1028;
const CROP_H = 892;

const MAX_ARCHIVE_FRAMES = 12;
const MAX_ARCHIVE_AGE_SEC = 3 * 3600;
const REFRESH_TTL_MS = 60_000;
const PNG_MAGIC = '89504e470d0a1a0a';
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==',
  'base64',
);

const rainDirectory = path.join(healthDirectory, 'bmkg-rain');

type CachedGrid = {
  stamp: number;
  time: string;
  grid: Uint8Array;
};

const gridCache = new Map<number, CachedGrid>();
let lastRefreshAt = 0;
let blockedUntil = 0;
let lastModifiedHeader: string | null = null;
let lastEtagHeader: string | null = null;
let refreshPending: Promise<number | null> | null = null;
const BLOCKED_COOLDOWN_MS = 15 * 60_000;
const POLITE_USER_AGENT = 'Pantau-Jombang/1.0 (+https://pantaujombang.web.id)';

function lngToCropX(lng: number) {
  return REF_X + (lng - REF_LNG) * PX_PER_DEG - CROP_X;
}

function latToCropY(lat: number) {
  return REF_Y + (REF_LAT - lat) * PX_PER_DEG - CROP_Y;
}

function classifyRgb(r: number, g: number, b: number): number {
  // Exact BMKG H08_RP_Jatim.png rain classes:
  // 1 Slight:     (127, 255, 255) — cold cloud / anvil canopy (kept clear on map)
  // 2 Moderate:   ( 85, 255,  85) — active light-moderate rain core
  // 3 Heavy:      (255, 255,  85) — active heavy rain core
  // 4 Very Heavy: (255,  42,  85) — intense storm core
  if (Math.abs(r - 127) <= 24 && g >= 230 && b >= 230) return 1;
  if (Math.abs(r - 85) <= 24 && g >= 230 && Math.abs(b - 85) <= 24) return 2;
  if (r >= 230 && g >= 230 && Math.abs(b - 85) <= 24) return 3;
  if (r >= 230 && Math.abs(g - 42) <= 26 && Math.abs(b - 85) <= 26) return 4;
  return 0;
}

function isDryBackground(r: number, g: number, b: number): boolean {
  // Pure white sea (255, 255, 255) or tan land (255, 226, 171)
  if (r >= 242 && g >= 242 && b >= 242) return true;
  if (r >= 240 && Math.abs(g - 226) <= 18 && Math.abs(b - 171) <= 20) return true;
  return false;
}

function buildClassGrid(rgb: Buffer): Uint8Array {
  const total = CROP_W * CROP_H;
  const grid = new Uint8Array(total);
  const lineMask = new Uint8Array(total);

  for (let i = 0, p = 0; i < total; i++, p += 3) {
    const r = rgb[p];
    const g = rgb[p + 1];
    const b = rgb[p + 2];
    const cls = classifyRgb(r, g, b);
    if (cls > 0) {
      grid[i] = cls;
    } else if (!isDryBackground(r, g, b)) {
      // Any non-rain, non-background pixel is a BMKG border, gridline, tick, or text overlay.
      lineMask[i] = 1;
    }
  }

  // Iteratively heal BMKG overlay lines/dashes/borders sitting inside rain cells.
  // Lines on dry land stay 0 because they lack rain neighbors.
  const next = new Uint8Array(total);
  for (let pass = 0; pass < 5; pass++) {
    next.set(grid);
    let changed = false;
    for (let y = 1; y < CROP_H - 1; y++) {
      const row = y * CROP_W;
      for (let x = 1; x < CROP_W - 1; x++) {
        const idx = row + x;
        if (!lineMask[idx] || grid[idx] > 0) continue;
        let sum = 0;
        let rainCount = 0;
        let dryCount = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const nRow = (y + dy) * CROP_W;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nIdx = nRow + x + dx;
            const v = grid[nIdx];
            if (v > 0) {
              sum += v;
              rainCount++;
            } else if (!lineMask[nIdx]) {
              dryCount++;
            }
          }
        }
        if (rainCount >= 3 && rainCount >= dryCount) {
          next[idx] = Math.max(1, Math.min(4, Math.round(sum / rainCount)));
          changed = true;
        }
      }
    }
    grid.set(next);
    if (!changed) break;
  }

  return grid;
}

function rememberGrid(stamp: number, grid: Uint8Array) {
  gridCache.set(stamp, {stamp, time: new Date(stamp * 1000).toISOString(), grid});
  if (gridCache.size > MAX_ARCHIVE_FRAMES + 4) {
    const sorted = [...gridCache.keys()].sort((a, b) => a - b);
    while (sorted.length > MAX_ARCHIVE_FRAMES) {
      const oldest = sorted.shift()!;
      gridCache.delete(oldest);
    }
  }
}

async function persistGrid(stamp: number, grid: Uint8Array) {
  try {
    await fs.mkdir(rainDirectory, {recursive: true});
    const target = path.join(rainDirectory, `${stamp}.bin.gz`);
    const exists = await fs.access(target).then(() => true, () => false);
    if (!exists) {
      const compressed = gzipSync(grid, {level: 6});
      const temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
      try {
        await fs.writeFile(temp, compressed, {flag: 'wx'});
        await fs.rename(temp, target);
      } finally {
        await fs.unlink(temp).catch(() => {});
      }
    }

    // Prune stale frames beyond retention count or age
    const nowSec = Math.floor(Date.now() / 1000);
    const entries = await fs.readdir(rainDirectory).catch(() => []);
    const stamps = entries
      .map(name => /^(\d{10})\.bin\.gz$/.exec(name))
      .filter((match): match is RegExpExecArray => !!match)
      .map(match => Number(match[1]))
      .sort((a, b) => a - b);

    const cutoff = nowSec - MAX_ARCHIVE_AGE_SEC;
    const toRemove = new Set<number>();
    for (const s of stamps) {
      if (s < cutoff) toRemove.add(s);
    }
    const kept = stamps.filter(s => !toRemove.has(s));
    while (kept.length > MAX_ARCHIVE_FRAMES) {
      toRemove.add(kept.shift()!);
    }
    await Promise.all(
      [...toRemove].map(s => fs.unlink(path.join(rainDirectory, `${s}.bin.gz`)).catch(() => {})),
    );
  } catch {
    // Disk archive is best-effort; in-memory cache still serves tiles cleanly.
  }
}

async function listDiskStamps(): Promise<number[]> {
  try {
    const entries = await fs.readdir(rainDirectory);
    const nowSec = Math.floor(Date.now() / 1000);
    return entries
      .map(name => /^(\d{10})\.bin\.gz$/.exec(name))
      .filter((match): match is RegExpExecArray => !!match)
      .map(match => Number(match[1]))
      .filter(s => s >= nowSec - MAX_ARCHIVE_AGE_SEC && s <= nowSec + 300)
      .sort((a, b) => a - b)
      .slice(-MAX_ARCHIVE_FRAMES);
  } catch {
    return [];
  }
}

async function loadGrid(stamp: number): Promise<CachedGrid | null> {
  const cached = gridCache.get(stamp);
  if (cached) return cached;
  try {
    const raw = await fs.readFile(path.join(rainDirectory, `${stamp}.bin.gz`));
    const unpacked = gunzipSync(raw);
    if (unpacked.byteLength !== CROP_W * CROP_H) return null;
    const grid = new Uint8Array(unpacked.buffer, unpacked.byteOffset, unpacked.byteLength);
    rememberGrid(stamp, grid);
    return gridCache.get(stamp) || null;
  } catch {
    return null;
  }
}

export async function refreshBmkgRainFrame(force = false): Promise<number | null> {
  const now = Date.now();
  if (now < blockedUntil) {
    return gridCache.size > 0 ? Math.max(...gridCache.keys()) : null;
  }
  if (!force && now - lastRefreshAt < REFRESH_TTL_MS && gridCache.size > 0) {
    return Math.max(...gridCache.keys());
  }
  if (refreshPending) return refreshPending;

  refreshPending = (async () => {
    const headers: Record<string, string> = {
      Accept: 'image/png',
      'User-Agent': POLITE_USER_AGENT,
    };
    if (!force && lastModifiedHeader && gridCache.size > 0) {
      headers['If-Modified-Since'] = lastModifiedHeader;
    }
    if (!force && lastEtagHeader && gridCache.size > 0) {
      headers['If-None-Match'] = lastEtagHeader;
    }

    const response = await fetch(BMKG_RAIN_IMAGE_URL, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
      headers,
    });

    if (response.status === 304 && gridCache.size > 0) {
      lastRefreshAt = Date.now();
      return Math.max(...gridCache.keys());
    }

    if (response.status === 403 || response.headers.get('cf-mitigated')) {
      blockedUntil = Date.now() + BLOCKED_COOLDOWN_MS;
      throw new Error(`BMKG Himawari HTTP ${response.status} (blocked)`);
    }

    if (!response.ok) {
      throw new Error(`BMKG Himawari HTTP ${response.status}`);
    }
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('image/png')) {
      throw new Error('Unexpected BMKG Himawari format');
    }
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > 5_000_000 || !response.body) {
      throw new Error('Invalid BMKG Himawari size');
    }

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 5_000_000) throw new Error('BMKG Himawari exceeds size limit');
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }

    const png = Buffer.concat(chunks);
    if (png.length < 8 || png.subarray(0, 8).toString('hex') !== PNG_MAGIC) {
      throw new Error('Invalid BMKG Himawari PNG');
    }

    const meta = await sharp(png).metadata();
    if (!meta.width || !meta.height || meta.width < CROP_X + CROP_W || meta.height < CROP_Y + CROP_H) {
      throw new Error('Unexpected BMKG Himawari dimensions');
    }

    const lastMod = response.headers.get('last-modified');
    const parsedMod = lastMod ? Date.parse(lastMod) : NaN;
    const rawStamp = Number.isFinite(parsedMod) ? Math.floor(parsedMod / 1000) : Math.floor(Date.now() / 1000);
    // Align to 10-minute Himawari-9 observation slot for clean, consistent timeline stamps
    const stamp = Math.floor(rawStamp / 600) * 600;

    const rgb = await sharp(png)
      .extract({left: CROP_X, top: CROP_Y, width: CROP_W, height: CROP_H})
      .removeAlpha()
      .raw()
      .toBuffer();

    const grid = buildClassGrid(rgb);
    rememberGrid(stamp, grid);
    await persistGrid(stamp, grid);

    lastRefreshAt = Date.now();
    lastModifiedHeader = lastMod;
    lastEtagHeader = response.headers.get('etag');
    return stamp;
  })().finally(() => {
    refreshPending = null;
  });

  return refreshPending;
}

export async function getBmkgRainHistory(): Promise<{
  frames: Array<{id: string; stamp: number; time: string}>;
  latestStamp: number | null;
}> {
  try {
    await refreshBmkgRainFrame(false);
  } catch {
    // Fall back to any recent frames already archived in memory or disk
  }

  const diskStamps = await listDiskStamps();
  const merged = new Set<number>([...gridCache.keys(), ...diskStamps]);
  const nowSec = Math.floor(Date.now() / 1000);
  const stamps = [...merged]
    .filter(s => s >= nowSec - MAX_ARCHIVE_AGE_SEC && s <= nowSec + 300)
    .sort((a, b) => a - b)
    .slice(-MAX_ARCHIVE_FRAMES);

  const frames = stamps.map(stamp => ({
    id: `bmkg-${stamp}`,
    stamp,
    time: new Date(stamp * 1000).toISOString(),
  }));

  return {
    frames,
    latestStamp: stamps.length ? stamps[stamps.length - 1] : null,
  };
}

function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

// Active-core rain color ramp (BMKG Slight=1 is suppressed to transparent so
// non-raining cold cloud canopies stay clean/white on the map):
// 0..1 BMKG Moderate (Green #22c55e -> #16a34a)
// 1..2 BMKG Heavy (Yellow transition edge #facc15 -> Orange #f97316)
// 2..3 BMKG Very Heavy (Red #ef4444 -> Deep Red #b91c1c, aligned with BMKG legend)
function colorForActiveIntensity(s: number): [number, number, number, number] {
  if (s < 0.16) return [0, 0, 0, 0];
  if (s <= 1.0) {
    const t = Math.min(1, (s - 0.16) / 0.84);
    return [lerp(34, 22, t), lerp(197, 163, t), lerp(94, 74, t), Math.round(60 + 140 * t)];
  }
  if (s <= 1.45) {
    const t = (s - 1.0) / 0.45;
    return [lerp(22, 250, t), lerp(163, 204, t), lerp(74, 21, t), lerp(200, 222, t)];
  }
  if (s <= 2.0) {
    const t = (s - 1.45) / 0.55;
    return [lerp(250, 249, t), lerp(204, 115, t), lerp(21, 22, t), lerp(222, 236, t)];
  }
  const t = Math.min(1, s - 2.0);
  if (t < 0.55) {
    const u = t / 0.55;
    return [lerp(249, 239, u), lerp(115, 68, u), lerp(22, 68, u), lerp(236, 244, u)];
  }
  const u = (t - 0.55) / 0.45;
  return [lerp(239, 185, u), lerp(68, 28, u), lerp(68, 28, u), lerp(244, 248, u)];
}

export async function renderBmkgRainTile(
  frameId: string,
  z: number,
  x: number,
  y: number,
): Promise<Buffer | null> {
  const match = /^bmkg-(\d{10})$/.exec(frameId);
  if (!match) return null;
  const stamp = Number(match[1]);
  const entry = await loadGrid(stamp);
  if (!entry) return null;

  const {grid} = entry;
  const size = 256;
  const n = 2 ** z;

  // Compute crop coordinates for all 256 columns and 256 rows once
  const cxArr = new Float64Array(size);
  const cyArr = new Float64Array(size);

  let minCx = Infinity;
  let maxCx = -Infinity;
  for (let px = 0; px < size; px++) {
    const lng = ((x + (px + 0.5) / size) / n) * 360 - 180;
    const cx = lngToCropX(lng);
    cxArr[px] = cx;
    if (cx < minCx) minCx = cx;
    if (cx > maxCx) maxCx = cx;
  }

  let minCy = Infinity;
  let maxCy = -Infinity;
  for (let py = 0; py < size; py++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (py + 0.5) / size)) / n))) * 180) / Math.PI;
    const cy = latToCropY(lat);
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

      // Suppress BMKG Slight (1 = cold cloud / anvil) to 0 so only active rain cores (2..4) paint.
      const v00 = grid[r0 + x0];
      const v10 = grid[r0 + x0 + 1];
      const v01 = grid[r1 + x0];
      const v11 = grid[r1 + x0 + 1];
      const s00 = v00 > 1 ? v00 - 1 : 0;
      const s10 = v10 > 1 ? v10 - 1 : 0;
      const s01 = v01 > 1 ? v01 - 1 : 0;
      const s11 = v11 > 1 ? v11 - 1 : 0;

      if (s00 === 0 && s10 === 0 && s01 === 0 && s11 === 0) {
        rgba[out] = 0;
        rgba[out + 1] = 0;
        rgba[out + 2] = 0;
        rgba[out + 3] = 0;
        continue;
      }

      const s = s00 * fx1 * fy1 + s10 * fx * fy1 + s01 * fx1 * fy + s11 * fx * fy;
      const [r, g, b, a] = colorForActiveIntensity(s);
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

// Active-core level alignment with the rendered map overlay:
// raw 0 (Dry) / 1 (Slight cold cloud) -> 'none'
// raw 2 (BMKG Moderate) -> 'light' (Green on map)
// raw 3 (BMKG Heavy) -> 'heavy' (Orange on map)
// raw 4 (BMKG Very Heavy) -> 'very-heavy' (Red on map)
function activeLevelForClass(cls: number): SatelliteRainLevel {
  if (cls >= 4) return 'very-heavy';
  if (cls === 3) return 'heavy';
  if (cls === 2) return 'light';
  return 'none';
}

const ACTIVE_LEVEL_LABEL: Record<SatelliteRainLevel, string> = {
  none: 'Tidak tampak inti hujan',
  light: 'Inti hujan ringan–sedang',
  moderate: 'Inti hujan sedang',
  heavy: 'Hujan lebat / deras',
  'very-heavy': 'Hujan sangat lebat / badai',
};

const SHORT_LEVEL_LABEL: Record<SatelliteRainLevel, string> = {
  none: 'cerah/berawan',
  light: 'ringan–sedang',
  moderate: 'sedang',
  heavy: 'lebat / deras',
  'very-heavy': 'sangat lebat',
};

export async function sampleBmkgRainAt(point: Position): Promise<SatelliteRain | null> {
  const history = await getBmkgRainHistory();
  if (!history.latestStamp) return null;
  const entry = await loadGrid(history.latestStamp);
  if (!entry) return null;

  // Require the frame to be within the last 45 minutes to report as live satellite status
  if (Date.now() - entry.stamp * 1000 > 45 * 60_000) return null;

  const cx = Math.round(lngToCropX(point.lng));
  const cy = Math.round(latToCropY(point.lat));
  if (cx < 0 || cx >= CROP_W || cy < 0 || cy >= CROP_H) return null;

  const {grid} = entry;
  // Exact point (plus immediate 1px neighbor check so single-pixel boundaries stay steady)
  let atPoint = grid[cy * CROP_W + cx];
  if (atPoint < 2) {
    let hitCount = 0;
    let maxImmediate = atPoint;
    for (let dy = -1; dy <= 1; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= CROP_H) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        if (nx < 0 || nx >= CROP_W) continue;
        const v = grid[ny * CROP_W + nx];
        if (v >= 2) {
          hitCount++;
          if (v > maxImmediate) maxImmediate = v;
        }
      }
    }
    if (hitCount >= 3) atPoint = maxImmediate;
  }

  // Max intensity within ~3 km radius (9 px at 342 px/deg ≈ 2.9 km)
  let nearbyMax = atPoint;
  const radius = 9;
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    const ny = cy + dy;
    if (ny < 0 || ny >= CROP_H) continue;
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > r2) continue;
      const nx = cx + dx;
      if (nx < 0 || nx >= CROP_W) continue;
      const v = grid[ny * CROP_W + nx];
      if (v > nearbyMax) nearbyMax = v;
    }
  }

  const level = activeLevelForClass(atPoint);
  const nearbyLevel = activeLevelForClass(nearbyMax);

  let label: string;
  let detail: string;
  if (atPoint >= 2) {
    label = ACTIVE_LEVEL_LABEL[level];
    detail =
      nearbyMax > atPoint
        ? `Terdeteksi di titik ini (hingga ${SHORT_LEVEL_LABEL[nearbyLevel]} dalam radius 3 km).`
        : 'Terdeteksi langsung sebagai inti hujan aktif pada satelit BMKG Himawari-9.';
  } else if (nearbyMax >= 2) {
    label = `Hujan ${SHORT_LEVEL_LABEL[nearbyLevel]} di sekitar`;
    detail = 'Inti hujan aktif terdeteksi dalam radius ~3 km dari titik ini pada satelit BMKG Himawari-9.';
  } else if (atPoint === 1 || nearbyMax === 1) {
    label = 'Berawan / potensi gerimis tipis';
    detail = 'Satelit BMKG mendeteksi tutupan awan dingin (Slight) tanpa inti hujan aktif di peta.';
  } else {
    label = 'Tidak tampak awan hujan';
    detail = 'Citra satelit BMKG Himawari-9 tidak mendeteksi inti hujan dalam radius 3 km.';
  }

  return {
    level,
    nearbyLevel,
    label,
    detail,
    observedAt: entry.time,
    source: 'BMKG Himawari-9',
    sourceUrl: BMKG_RAIN_IMAGE_URL,
  };
}
