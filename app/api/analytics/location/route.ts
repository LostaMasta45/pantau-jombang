import {NextRequest, NextResponse} from 'next/server';
import {serviceSupabase} from '@/lib/supabase/server';
import {analyticsEnabled, errorResponse, HttpError, jsonBody, noStore, rateLimit, sameOrigin, visitorIdentity} from '@/lib/analytics/server';

export async function POST(request: NextRequest) {
  try {
    sameOrigin(request);
    if (!analyticsEnabled(request)) throw new HttpError(503, 'Berbagi lokasi belum tersedia.');
    const identity = visitorIdentity(request, false);
    if (!identity) throw new HttpError(409, 'Sesi belum siap. Coba lagi sebentar.');
    await rateLimit(request, 'location', 60);
    const body = await jsonBody(request); const db = serviceSupabase();
    if (body.action === 'consent') {
      const {data, error} = await db.rpc('cctv_geo_consent', {p_visitor: identity.id});
      if (error) throw new HttpError(409, 'Sesi belum siap. Coba lagi sebentar.');
      return NextResponse.json({revision: data}, {headers: noStore});
    }
    const {lat, lng, accuracy, revision} = body;
    if (body.action !== 'location' || typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat)>90
      || typeof lng !== 'number' || !Number.isFinite(lng) || Math.abs(lng)>180
      || typeof accuracy !== 'number' || !Number.isFinite(accuracy) || accuracy<0 || accuracy>20000000
      || !Number.isInteger(revision) || Number(revision)<1) throw new HttpError(400, 'Lokasi tidak valid.');
    const {data, error} = await db.rpc('cctv_store_location', {
      p_visitor: identity.id, p_revision: revision, p_lat: Math.round(lat*100)/100,
      p_lng: Math.round(lng*100)/100, p_accuracy: Math.max(800, accuracy),
    });
    if (error) throw new HttpError(503, 'Lokasi belum berhasil disimpan.');
    if (!data) throw new HttpError(409, 'Persetujuan lokasi sudah berubah.');
    return NextResponse.json({ok: true}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
export async function DELETE(request: NextRequest) {
  try {
    sameOrigin(request);
    // Revocation remains available when tracking is switched off.
    const identity = visitorIdentity(request, false);
    if (identity) {
      const {error} = await serviceSupabase().rpc('cctv_revoke_location', {p_visitor: identity.id});
      if (error) throw new HttpError(503, 'Penghapusan belum berhasil. Silakan coba lagi.');
    }
    return NextResponse.json({ok: true}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
