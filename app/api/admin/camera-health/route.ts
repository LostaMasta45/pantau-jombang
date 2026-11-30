import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, noStore} from '@/lib/analytics/server';
import {readSnapshot, publicSnapshot, readHistory} from '@/lib/health/store';
import {cameraById} from '@/lib/catalog';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const id = new URL(request.url).searchParams.get('id');
    if (id !== null && !cameraById.has(Number(id))) return Response.json({error: 'Kamera tidak terdaftar.'}, {status: 400, headers: noStore});
    const snapshot = await readSnapshot();
    // Full history is read only for an explicitly selected camera, never on every poll.
    const history = id === null ? undefined : (await readHistory()).filter(e => e.cameraId === Number(id) && e.at >= Date.now() - 7 * 86400_000);
    return Response.json({...publicSnapshot(snapshot), aggregates: snapshot.aggregates, history}, {headers: noStore});
  } catch (error) {return errorResponse(error);}
}
