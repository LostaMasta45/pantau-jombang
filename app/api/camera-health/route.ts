import {publicSnapshot, readSnapshot} from '@/lib/health/store';
import {parseIds, publicHeaders, sameOrigin, smallJson} from '@/lib/health/api';
import {CAMERA_HEALTH_TTL, type PublicHealth} from '@/lib/camera-health';
import {cameraById, cameras} from '@/lib/catalog';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function productionHealth(ids: number[] | undefined, signal: AbortSignal) {
  const url = new URL('https://pantaujombang.web.id/api/camera-health');
  const selected = ids ?? cameras.map(camera => camera.id);
  const monitor = (id: number) => cameraById.get(id)!.monitorId;
  if (ids) url.searchParams.set('ids', [...new Set(ids.map(monitor))].join(','));
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
    });
    if (!response.ok) return null;
    const snapshot = await response.json() as PublicHealth;
    if (snapshot?.workerState !== 'running' || !snapshot.cameras || !snapshot.source
      || !Number.isFinite(snapshot.updatedAt) || Date.now() - snapshot.updatedAt > 2 * CAMERA_HEALTH_TTL
      || !selected.every(id => snapshot.cameras[monitor(id)])) return null;
    const mapped = Object.fromEntries(selected.map(id => [id, snapshot.cameras[monitor(id)]]));
    return {...snapshot, cameras: mapped, dataOrigin: 'production' as const};
  } catch {return null;}
}

async function result(request: Request, ids?: number[]) {
  try {
    const local = await readSnapshot().then(snapshot => publicSnapshot(snapshot, ids)).catch(() => null);
    if (process.env.NODE_ENV === 'development' && local?.workerState !== 'running') {
      const production = await productionHealth(ids, request.signal);
      if (production) return Response.json(production, {headers: publicHeaders});
    }
    if (!local) throw new Error('Penyimpanan monitoring tidak dapat dibaca.');
    return Response.json(local, {headers: publicHeaders});
  }
  catch {return Response.json({error: 'Cache monitoring belum tersedia.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});}
}
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('ids');
  try {return await result(request, query === null ? undefined : parseIds(query.split(',').map(Number)));}
  catch {return Response.json({error: 'ID kamera tidak valid.'}, {status: 400, headers: {'Cache-Control': 'no-store'}});}
}
/** Legacy read-only compatibility: never opens a source connection. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({error: 'Asal permintaan tidak valid.'}, {status: 403});
  try {const {ids} = await smallJson(request); return await result(request, parseIds(ids, 4));}
  catch {return Response.json({error: 'Pilih paling banyak empat kamera terdaftar.'}, {status: 400});}
}
