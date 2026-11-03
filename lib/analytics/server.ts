import 'server-only';
import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
import {NextRequest, NextResponse} from 'next/server';
import {serviceSupabase, databaseReady} from '@/lib/supabase/server';
import type {CollectionStatus} from './types';

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const noStore = {'Cache-Control': 'private, no-store'};
export function errorResponse(error: unknown) {
  if (error instanceof HttpError) return NextResponse.json({error: error.message}, {status: error.status, headers: noStore});
  // Do not include database details or visitor payloads in the response/logs.
  console.error('[pantau-admin] Request failed', error instanceof Error ? error.name : 'UnknownError');
  return NextResponse.json({error: 'Layanan sementara tidak tersedia. Coba lagi nanti.'}, {status: 503, headers: noStore});
}

export function requestOrigin(request: Request) {
  // Next may use localhost internally while the browser uses 127.0.0.1.
  const url = new URL(request.url);
  const host = request.headers.get('host');
  if (host) url.host = host;
  return url.origin;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== requestOrigin(request)) throw new HttpError(403, 'Permintaan harus berasal dari aplikasi ini.');
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new HttpError(403, 'Permintaan tidak diizinkan.');
}

export async function jsonBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Gunakan format JSON.');
  if (Number(request.headers.get('content-length')) > 4096) throw new HttpError(413, 'Permintaan terlalu besar.');
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, 'Permintaan kosong.');
  const chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) {
      const {done, value} = await reader.read(); if (done) break;
      length += value.byteLength;
      if (length > 4096) { await reader.cancel(); throw new HttpError(413, 'Permintaan terlalu besar.'); }
      chunks.push(value);
    }
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Permintaan tidak valid.');
  } finally { reader.releaseLock(); }
}

export function analyticsCollection(request: Request): CollectionStatus {
  const url = new URL(requestOrigin(request));
  if (!databaseReady() || (process.env.ANALYTICS_SIGNING_SECRET?.length ?? 0) < 32) return {enabled: false, reason: 'unconfigured'};
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return {enabled: false, reason: 'local'};
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return {enabled: false, reason: 'preview'};
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== 'true') return {enabled: false, reason: 'disabled'};
  if (!process.env.VERCEL_ENV && process.env.NODE_ENV !== 'production') return {enabled: false, reason: 'development'};
  if (url.protocol !== 'https:') return {enabled: false, reason: 'insecure'};
  return {enabled: true, reason: 'active'};
}

export function analyticsEnabled(request: Request) {
  return analyticsCollection(request).enabled && !/bot\b|spider|crawler|HeadlessChrome/i.test(request.headers.get('user-agent') ?? '');
}

function sign(value: string) {
  const secret = process.env.ANALYTICS_SIGNING_SECRET;
  if (!secret || secret.length < 32) throw new HttpError(503, 'Statistik belum dikonfigurasi.');
  return createHmac('sha256', secret).update(value).digest('hex');
}
const cookieName = 'pantau_visitor';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is string { return typeof value === 'string' && uuid.test(value); }
export function visitorIdentity(request: NextRequest, create = true) {
  const raw = request.cookies.get(cookieName)?.value;
  if (raw) {
    const [id, issued, signature] = raw.split('.');
    if (isUuid(id) && /^\d{13}$/.test(issued ?? '') && /^[a-f0-9]{64}$/.test(signature ?? '')
      && Date.now() - Number(issued) < 30 * 86400000 && Number(issued) <= Date.now()
      && timingSafeEqual(Buffer.from(sign(`${id}.${issued}`)), Buffer.from(signature))) return {id, cookie: raw, fresh: false};
  }
  if (!create) return null;
  const id = randomUUID(); const issued = Date.now();
  return {id, cookie: `${id}.${issued}.${sign(`${id}.${issued}`)}`, fresh: true};
}
export function withVisitor(response: NextResponse, identity: NonNullable<ReturnType<typeof visitorIdentity>>) {
  if (identity.fresh) response.cookies.set(cookieName, identity.cookie, {httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 30 * 86400});
  return response;
}

export async function rateLimit(request: Request, scope: string, limit = 120) {
  // Only trust the client IP forwarded by our hosting edge; retain an hourly HMAC, never a raw IP.
  const address = process.env.VERCEL ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() : null;
  const key = sign(`${scope}:${address ?? 'shared'}:${Math.floor(Date.now() / 3600000)}`);
  const {data, error} = await serviceSupabase().rpc('cctv_rate_limit', {p_key: key, p_limit: limit});
  if (error) throw new HttpError(503, 'Layanan sementara tidak tersedia.');
  if (!data) throw new HttpError(429, 'Terlalu banyak permintaan. Coba lagi sebentar.');
}
