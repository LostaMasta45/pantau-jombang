import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, HttpError, noStore} from '@/lib/analytics/server';
import {serviceSupabase} from '@/lib/supabase/server';
export async function GET() {
  try {
    await requireAdmin(true);
    const {data, error} = await serviceSupabase().rpc('cctv_location_list');
    if (error) throw new HttpError(503, 'Peta pengunjung belum tersedia.');
    return Response.json({locations: data}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
