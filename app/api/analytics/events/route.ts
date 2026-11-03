import {NextRequest, NextResponse} from 'next/server';
import {cameraById} from '@/lib/catalog';
import {serviceSupabase} from '@/lib/supabase/server';
import {analyticsEnabled, errorResponse, HttpError, isUuid, jsonBody, noStore, rateLimit, sameOrigin, visitorIdentity, withVisitor} from '@/lib/analytics/server';

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    if (!analyticsEnabled(request)) return new NextResponse(null, {status: 204, headers: noStore});
    const body = await jsonBody(request);
    if (!isUuid(body.id) || typeof body.kind !== 'string' || !['page_view','heartbeat','camera_open','camera_status'].includes(body.kind)
      || typeof body.path !== 'string' || !['/','/pantau'].includes(body.path)) throw new HttpError(400, 'Event tidak valid.');
    const cameraId = body.cameraId;
    if (cameraId !== undefined && (!Number.isInteger(cameraId) || !cameraById.has(cameraId as number))) throw new HttpError(400, 'Kamera tidak terdaftar.');
    if (body.status !== undefined && (typeof body.status !== 'string' || !['connecting','connected','unavailable','paused'].includes(body.status))) throw new HttpError(400, 'Status tidak valid.');
    if (String(body.kind).startsWith('camera_') && (cameraId === undefined || body.status === undefined || body.path !== '/pantau')) throw new HttpError(400, 'Event kamera tidak lengkap.');
    const identity = visitorIdentity(request)!;
    if (identity.fresh) await rateLimit(request, 'visitor-start', 120);
    const {data, error} = await serviceSupabase().rpc('cctv_record_event', {
      p_visitor: identity.id, p_id: body.id, p_kind: body.kind, p_path: body.path,
      p_camera: cameraId ?? null, p_status: body.status ?? null,
    });
    if (error) throw new HttpError(503, 'Statistik sementara tidak tersedia.');
    return withVisitor(NextResponse.json({ok: true, visitId: data}, {headers: noStore}), identity);
  } catch (error) { return errorResponse(error); }
}
