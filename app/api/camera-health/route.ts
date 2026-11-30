import {cameras} from '@/lib/catalog';
import {publicSnapshot, readSnapshot} from '@/lib/health/store';
import {parseIds, publicHeaders, sameOrigin, smallJson} from '@/lib/health/api';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
async function result(ids?: number[]) {
  try {return Response.json(publicSnapshot(await readSnapshot(), ids), {headers: publicHeaders});}
  catch {return Response.json({error: 'Cache monitoring belum tersedia.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});}
}
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('ids');
  try {return await result(query === null ? cameras.map(c => c.id) : parseIds(query.split(',').map(Number)));}
  catch {return Response.json({error: 'ID kamera tidak valid.'}, {status: 400, headers: {'Cache-Control': 'no-store'}});}
}
/** Legacy read-only compatibility: never opens a source connection. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({error: 'Asal permintaan tidak valid.'}, {status: 403});
  try {const {ids} = await smallJson(request); return await result(parseIds(ids, 4));}
  catch {return Response.json({error: 'Pilih paling banyak empat kamera terdaftar.'}, {status: 400});}
}
