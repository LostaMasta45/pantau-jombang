import https from 'node:https';
import type {IncomingMessage} from 'node:http';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Readable} from 'node:stream';
import {sourceAgent, SOURCE_HOST} from '@/lib/source-tls';
import {mjpegFrames} from '@/lib/mjpeg';

const origin = 'https://' + SOURCE_HOST;
const home = origin + '/v2/';
type Session = {
  cookie: string;
  csrf: string;
  expires: number;
  monitors: Set<number>;
  photos: Map<number, string>;
  streams: Map<number, Promise<{path: string; expires: number}>>;
};
const cache = globalThis as typeof globalThis & {
  v2Session?: Session;
  v2Pending?: Promise<Session>;
  v2AuthBlockedUntil?: number;
};
const AUTH_FAILURE_COOLDOWN_MS = 30_000;

function denied() {
  return Object.assign(new Error('Sesi publik CCTV belum tersedia.'), {code: 'SOURCE_AUTH'});
}

// Only use paths constructed here or validated against the public v2 origin.
// Redirects and upstream response headers never reach the browser.
async function request(path: string, signal: AbortSignal, session?: Session, data?: string) {
  signal.throwIfAborted();
  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    const req = https.request({
      hostname: SOURCE_HOST, agent: sourceAgent, path, method: data ? 'POST' : 'GET', signal,
      headers: {
        'User-Agent': 'Pantau-Jombang/0.2',
        ...(session ? {Cookie: session.cookie, Referer: home} : {'Accept-Encoding': 'gzip'}),
        ...(data ? {Origin: origin, 'Content-Type': 'application/json'} : {}),
      },
    }, resolve);
    req.once('error', reject);
    req.setTimeout(12000, () => req.destroy(Object.assign(new Error('Source timeout'), {code:'ETIMEDOUT'})));
    req.end(data);
  });
  if (response.statusCode !== 200) {
    response.destroy();
    if (response.statusCode === 401 || response.statusCode === 403) throw denied();
    throw new Error('Camera unavailable');
  }
  return response;
}

async function readBody(response: IncomingMessage, limit: number) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > limit) throw new Error('Source response too large');
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  return response.headers['content-encoding'] === 'gzip' ? gunzipSync(bytes, {maxOutputLength: limit}) : bytes;
}

function mediaPath(value: string, kind: 'thumb' | 'stream', id: number) {
  const url = new URL(value, home);
  const expires = Number(url.searchParams.get('exp')) * 1000;
  if (url.origin !== origin || url.username || url.password || url.pathname !== '/v2/' + kind + '.php'
    || url.searchParams.getAll('m').join() !== String(id) || !url.searchParams.get('sig')
    || !Number.isFinite(expires) || expires <= Date.now() || url.search.length > 2048) {
    throw new Error('Invalid media address');
  }
  return {path: url.pathname + url.search, expires};
}

async function publicPage() {
  const signal = AbortSignal.timeout(16500);
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await request('/v2/', signal);
      const html = (await readBody(response, 2_000_000)).toString('utf8');
      return {html, response};
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (signal.aborted || attempt > 0 || !['ECONNRESET','EPIPE'].includes(code || '')) throw error;
    }
  }
}

// Read only the public location metadata. Never persist signed thumbnails,
// session cookies or the original page along with the catalog.
export async function publicLocations() {
  const {html} = await publicPage();
  const json = /\b(?:const|let|var)\s+cctvData\s*=\s*(\[.*?\])\s*;/s.exec(html)?.[1];
  if (!json) throw new Error('Data lokasi Kominfo tidak ditemukan.');
  const rows: unknown = JSON.parse(json);
  const cards = Array.from(html.matchAll(/\bdata-mid=["'](\d{1,4})["']/g), m => Number(m[1]));
  if (!Array.isArray(rows) || !rows.length || rows.length !== cards.length) throw new Error('Katalog Kominfo tidak lengkap.');
  const seen = new Set<number>();
  const entries = rows.map(row => {
    const sourceId = Number(row?.id), monitorId = Number(row?.mid);
    const name = String(row?.nama ?? '').trim(), category = String(row?.kategori ?? '').trim();
    const lat = Number(row?.lat), lng = Number(row?.lng);
    if (!Number.isSafeInteger(sourceId) || sourceId < 1 || seen.has(sourceId)
      || !Number.isInteger(monitorId) || monitorId < 1 || monitorId > 9999
      || !name || name.length > 150 || !category || category.length > 80
      || !(lat > -9 && lat < -6 && lng > 111 && lng < 114)) {
      throw new Error('Entri katalog Kominfo tidak valid.');
    }
    seen.add(sourceId);
    return {sourceId, monitorId, name, category, lat, lng};
  });
  if (cards.sort().join() !== entries.map(row => row.monitorId).sort().join()) throw new Error('Daftar monitor Kominfo berbeda.');
  return entries.sort((a,b) => a.sourceId - b.sourceId);
}

async function loadSession(): Promise<Session> {
  const {html, response} = await publicPage();
  const cookie = response.headers['set-cookie']?.map(v => v.split(';')[0]).join('; ');
  const csrf = /\bV2_CSRF\s*=\s*["']([^"']{1,1024})["']/.exec(html)?.[1];
  const monitors = new Set(Array.from(html.matchAll(/\bdata-mid=["'](\d{1,4})["']/g), m => Number(m[1])));
  if (!cookie || !csrf || !monitors.size) throw denied();
  const photos = new Map<number, string>();
  for (const match of html.matchAll(/\bsrc=["'](thumb\.php\?[^"']+)["']/g)) {
    const value = match[1].replaceAll('&amp;', '&');
    const id = Number(new URL(value, home).searchParams.get('m'));
    if (!monitors.has(id)) continue;
    try { photos.set(id, mediaPath(value, 'thumb', id).path); } catch { /* Ignore invalid thumbnails. */ }
  }
  return {cookie, csrf, monitors, photos, streams: new Map(), expires: Date.now() + 15 * 60_000};
}

export function forgetSession() {
  delete cache.v2Session;
}

export async function publicSession() {
  if (cache.v2Session && cache.v2Session.expires > Date.now()) return cache.v2Session;
  if (cache.v2AuthBlockedUntil && cache.v2AuthBlockedUntil > Date.now()) {
    throw denied();
  }
  // A tab closing must not abort the shared bootstrap for other viewers.
  cache.v2Pending ??= loadSession()
    .then(session => {
      delete cache.v2AuthBlockedUntil;
      return (cache.v2Session = session);
    })
    .catch(error => {
      if ((error as NodeJS.ErrnoException)?.code === 'SOURCE_AUTH') {
        cache.v2AuthBlockedUntil = Date.now() + AUTH_FAILURE_COOLDOWN_MS;
      }
      throw error;
    })
    .finally(() => {delete cache.v2Pending;});
  return cache.v2Pending;
}

export async function cameraSession(id: number) {
  const session = await publicSession();
  if (!session.monitors.has(id)) throw Object.assign(new Error('Monitor missing'), {code:'MONITOR_MISSING'});
  return session;
}

async function streamPath(session: Session, id: number) {
  const previous = session.streams.get(id);
  if (previous) {
    const result = await previous;
    if (result.expires > Date.now() + 10_000) return result.path;
    if (session.streams.get(id) !== previous) return streamPath(session, id);
  }
  const pending = (async () => {
    const response = await request('/v2/get_stream.php', AbortSignal.timeout(12000), session,
      JSON.stringify({m: id, csrf: session.csrf}));
    const {url} = JSON.parse((await readBody(response, 16384)).toString());
    if (typeof url !== 'string') throw new Error('Camera unavailable');
    return mediaPath(url, 'stream', id);
  })();
  session.streams.set(id, pending);
  try { return (await pending).path; }
  catch (error) { session.streams.delete(id); throw error; }
}

async function media(id: number, kind: 'thumb' | 'stream', signal: AbortSignal, attempts = 2) {
  for (let attempt = 1; ; attempt++) {
    signal.throwIfAborted();
    const session = await cameraSession(id);
    try {
      const path = kind === 'stream' ? await streamPath(session, id) : session.photos.get(id);
      if (!path) throw new Error('Camera unavailable');
      return await request(path, signal, session);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'SOURCE_AUTH' && cache.v2Session === session) forgetSession();
      if (signal.aborted || attempt >= attempts || !['SOURCE_AUTH','ECONNRESET','EPIPE'].includes(code || '')) throw error;
    }
  }
}

const cameraErrorFrames = new Set([
  'f5e0f1d9b1d5b3c83d1a6de1fb9e317534484eb28e613c849ebc19cb6c50f8e2',
  '9fdd230c44531e76a31cfb82ac955dcf2dda25f2ef2fc41028920ac813501163',
  '93b32084a341869c6cf796865995e81569b68fc01656e0ebe814f4196de1f011',
  // Identical solid RGB(1,1,1) JPEG from v2 live and photo on 14 Dec 2026.
  // Match the exact bytes so dark night footage is still accepted.
  'd9a31f2a9770b380668ff407431d705f9fbec0ace98b5b6dc47d5e109645866b',
]);
export function cameraPlaceholder(body:Buffer){return cameraErrorFrames.has(createHash('sha256').update(body).digest('hex'));}

export async function* cameraFrames(id: number, signal: AbortSignal) {
  const response = await media(id, 'stream', signal);
  try {
    const type = response.headers['content-type'] || '';
    const body = Readable.toWeb(response) as ReadableStream<Uint8Array>;
    for await (const bytes of mjpegFrames(new Response(body, {headers: {'Content-Type': type}}))) {
      const frame = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (cameraPlaceholder(frame)) throw new Error('Camera placeholder');
      yield frame;
    }
  } finally { response.destroy(); }
}

export async function cameraSnapshot(id: number, signal: AbortSignal, attempts = 2) {
  const response = await media(id, 'thumb', signal, attempts);
  if (!response.headers['content-type']?.startsWith('image/jpeg')) {
    response.destroy();
    throw new Error('Invalid image');
  }
  const body = await readBody(response, 8_000_000);
  if (body[0] !== 255 || body[1] !== 216 || body.at(-2) !== 255 || body.at(-1) !== 217) throw new Error('Invalid JPEG');
  if (cameraPlaceholder(body)) throw new Error('Camera placeholder');
  return body;
}

export function publicError(error: unknown) {
  const code = (error as NodeJS.ErrnoException)?.code;
  if (code === 'MONITOR_MISSING') return 'Kamera ini tidak tercantum di katalog publik Kominfo saat ini. Silakan pilih kamera lain.';
  if (code === 'SOURCE_AUTH') return 'Akses sumber CCTV publik Diskominfo sedang dibatasi (403) atau belum tersedia sementara. Coba lagi beberapa saat lagi.';
  if (code && /CERT|TLS/.test(code)) return 'Sertifikat koneksi sumber CCTV belum bisa diverifikasi.';
  if ((error as Error)?.message === 'Camera placeholder') return 'Kamera pada sumber CCTV sedang tidak mengirim gambar. Coba lagi nanti atau pilih kamera lain.';
  return 'Gambar dari sumber CCTV belum tersedia. Coba lagi atau pilih kamera lain.';
}
