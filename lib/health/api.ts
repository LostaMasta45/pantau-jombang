import {cameraById} from '../catalog';
export const publicHeaders = {'Cache-Control': 'public, max-age=15, s-maxage=15', 'X-Content-Type-Options': 'nosniff'};
export function parseIds(input: unknown, max = cameraById.size): number[] {
  if (!Array.isArray(input) || !input.length || input.length > max || !input.every(id => Number.isInteger(id) && cameraById.has(id))) throw new Error('ID kamera tidak valid.');
  return [...new Set<number>(input)];
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}
export async function smallJson(request: Request) {
  if (Number(request.headers.get('content-length')) > 1024) throw new Error('Permintaan terlalu besar.');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Permintaan kosong.');
  const chunks: Uint8Array[] = []; let size = 0;
  try {while (true) {const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > 1024) throw new Error('Permintaan terlalu besar.'); chunks.push(value);}}
  finally {await reader.cancel().catch(() => {}); reader.releaseLock();}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
