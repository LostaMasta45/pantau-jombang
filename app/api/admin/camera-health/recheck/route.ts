import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, noStore} from '@/lib/analytics/server';
import {enqueueRecheck} from '@/lib/health/store';
import {parseIds, sameOrigin, smallJson} from '@/lib/health/api';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  try {
    await requireAdmin(true);
    if (!sameOrigin(request)) return Response.json({error: 'Asal permintaan tidak valid.'}, {status: 403, headers: noStore});
    let ids: number[];
    try {ids = parseIds((await smallJson(request)).ids, 4);}
    catch {return Response.json({error: 'Pilih maksimal empat kamera terdaftar.'}, {status: 400, headers: noStore});}
    const result = await enqueueRecheck(ids);
    return Response.json(result, {status: result.accepted ? 202 : 429, headers: {...noStore, ...(!result.accepted ? {'Retry-After': '60'} : {})}});
  } catch (error) {return errorResponse(error);}
}
