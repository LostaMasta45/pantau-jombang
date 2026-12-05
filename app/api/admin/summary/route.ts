import {requireAdmin} from '@/lib/admin/auth';
import {analyticsCollection, errorResponse, HttpError, noStore} from '@/lib/analytics/server';
import {serviceSupabase} from '@/lib/supabase/server';
export async function GET(request: Request) {
  try {
    const access = await requireAdmin();
    const query = new URL(request.url).searchParams;
    const days = query.get('days') === '30' ? 30 : 7;
    const {data, error} = await serviceSupabase().rpc('cctv_admin_summary', {p_days: days});
    if (error || !data) throw new HttpError(503, 'Ringkasan belum tersedia.');
    return Response.json({...data, stats: {...data.stats, collection: analyticsCollection(request)}, access}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
