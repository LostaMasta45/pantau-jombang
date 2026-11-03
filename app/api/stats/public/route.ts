import {serviceSupabase, databaseReady} from '@/lib/supabase/server';
import {analyticsCollection, errorResponse, HttpError} from '@/lib/analytics/server';
export async function GET(request: Request) {
  try {
    if (!databaseReady()) throw new HttpError(503, 'Statistik belum tersedia.');
    const {data, error} = await serviceSupabase().rpc('cctv_public_stats');
    if (error || !data) throw new HttpError(503, 'Statistik sementara tidak tersedia.');
    return Response.json({...data, collection: analyticsCollection(request)}, {headers: {'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=30'}});
  } catch (error) { return errorResponse(error); }
}
