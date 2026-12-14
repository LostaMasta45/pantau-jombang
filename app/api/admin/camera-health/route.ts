import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, noStore} from '@/lib/analytics/server';
import {readSnapshot, publicSnapshot, readHistory} from '@/lib/health/store';
import {cameraById, cameras} from '@/lib/catalog';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (id !== null && !cameraById.has(Number(id))) return Response.json({error: 'Kamera tidak terdaftar.'}, {status: 400, headers: noStore});
    const snapshot = await readSnapshot();
    // Full history is read only for an explicitly selected camera, never on every poll.
    const history = id === null ? undefined : (await readHistory()).filter(e => e.cameraId === cameraById.get(Number(id))!.monitorId && e.at >= Date.now() - 7 * 86400_000);
    const aggregates = Object.fromEntries(cameras.map(camera => [camera.id, snapshot.aggregates[camera.monitorId]]));
    return Response.json({...publicSnapshot(snapshot), aggregates, history}, {headers: noStore});
  } catch (error) {return errorResponse(error);}
}
