import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {unknownHealth, type CameraHealth, type HealthReason} from '../camera-health';

export type Signature = {pixels: Uint8Array; hash: string; digest: string; mean: number; contrast: number};
export type Evidence = {anchor: Signature; since: number; samples: number; previousAt: number};
export async function fingerprint(jpeg: Buffer): Promise<Signature> {
  const metadata = await sharp(jpeg, {failOn: 'warning', limitInputPixels: 40_000_000}).metadata();
  const width = metadata.width!, height = metadata.height!;
  if (!width || !height || width < 16 || height < 16) throw new Error('Invalid JPEG');
  // Exclude clocks and labels along all four edges. No images are persisted.
  const pixels = await sharp(jpeg).extract({left: Math.floor(width * .2), top: Math.floor(height * .2), width: Math.floor(width * .6), height: Math.floor(height * .6)}).resize(32, 24, {fit: 'fill'}).greyscale().raw().toBuffer();
  const tiny = await sharp(pixels, {raw: {width: 32, height: 24, channels: 1}}).resize(9, 8, {fit: 'fill'}).greyscale().raw().toBuffer();
  let hash = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) hash += tiny[y * 9 + x] > tiny[y * 9 + x + 1] ? '1' : '0';
  const mean = pixels.reduce((sum, n) => sum + n, 0) / pixels.length;
  const contrast = Math.sqrt(pixels.reduce((sum, n) => sum + (n - mean) ** 2, 0) / pixels.length);
  return {pixels, hash, digest: createHash('sha256').update(jpeg).digest('hex'), mean, contrast};
}
export function validSample(previous: CameraHealth | undefined, sample: Signature, evidence: Evidence | undefined, now: number, responseMs: number, frameAt: number | null = null) {
  const health: CameraHealth = {...previous || unknownHealth(), status: 'connected', stale: false, checkedAt: now, lastValidAt: now, failures: 0, reason: null, responseMs, frameAt, freshness: 'unverified'};
  let distance: number | null = null, difference: number | null = null;
  let next: Evidence = {anchor: sample, since: now, samples: 1, previousAt: now};
  if (evidence) {
    distance = [...sample.hash].reduce((sum, bit, i) => sum + Number(bit !== evidence.anchor.hash[i]), 0);
    difference = sample.pixels.reduce((sum, n, i) => sum + Math.abs(n - evidence.anchor.pixels[i]), 0) / sample.pixels.length;
    // Quiet v2 scenes can differ by roughly one gray level even when live.
    // Only nearly identical central crops count toward a frozen-frame warning.
    if (distance <= 2 && difference <= 0.25) {
      next = {...evidence, samples: evidence.samples + 1, previousAt: now};
      // Low information scenes (dark or almost uniform) cannot prove a frozen camera.
      if (next.samples >= 3 && now - next.since >= 600_000 && sample.mean >= 18 && sample.contrast >= 8) health.freshness = 'suspected-frozen';
      else if (previous?.freshness === 'changed') health.freshness = 'changed';
    } else if (distance > 2 || difference > 1.2) {
      health.freshness = 'changed'; health.lastChangedAt = now;
    }
  }
  if (frameAt !== null && now - frameAt > 180_000) health.freshness = 'delayed';
  health.evidence = {samples: next.samples, since: next.since, comparedAt: evidence?.previousAt ?? null, hashDistance: distance, pixelDifference: difference};
  return {health, evidence: next};
}
export function failedSample(previous: CameraHealth | undefined, now: number, responseMs: number, reason: HealthReason): CameraHealth {
  const before = previous || unknownHealth(), failures = before.failures + 1;
  if (before.failures > 0 && now - before.checkedAt < 30_000) return before;
  return {...before, status: failures >= 3 ? 'unavailable' : 'rechecking', freshness: 'unverified', stale: false, checkedAt: now, failures, reason, responseMs};
}
export function sharedSourceFailure(error: unknown): HealthReason {
  const code = (error as NodeJS.ErrnoException)?.code || '';
  if (code === 'SOURCE_AUTH') return 'authentication';
  if (/CERT|TLS/.test(code)) return 'tls';
  return ['ECONNREFUSED','ECONNRESET','ENOTFOUND','EAI_AGAIN','EHOSTUNREACH','ETIMEDOUT'].includes(code) ? 'connection' : null;
}
export function probeFailure(previous: CameraHealth | undefined, error: unknown, now: number, responseMs: number) {
  const sourceReason = sharedSourceFailure(error);
  if (sourceReason) return {sourceReason, health: previous};
  const reason: HealthReason = /placeholder/i.test((error as Error).message) ? 'placeholder' : /image|jpeg|sharp|decode/i.test((error as Error).message) ? 'invalid-image' : ['TimeoutError','AbortError'].includes((error as Error).name) ? 'timeout' : 'camera';
  return {sourceReason: null, health: failedSample(previous, now, responseMs, reason)};
}
