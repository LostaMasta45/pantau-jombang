import {cameraIds} from '@/lib/catalog';
import {cameraSnapshot,publicError} from '@/lib/upstream';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(request:Request,{params}:{params:Promise<{monitor:string}>}){
  const {monitor}=await params;
  if(!/^\d{1,4}$/.test(monitor)||!cameraIds.has(Number(monitor)))return Response.json({error:'Kamera tidak terdaftar.'},{status:404});
  if(new URL(request.url).searchParams.get('mode')!=='single')return Response.json({error:'Live diputar langsung dari sumber. Gunakan API playback.'},{status:410});
  try{
    const body=await cameraSnapshot(Number(monitor),AbortSignal.any([request.signal,AbortSignal.timeout(15000)]));
    return new Response(new Uint8Array(body),{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','Content-Disposition':`attachment; filename="jombang-${monitor}.jpg"`}});
  }catch(error){return Response.json({error:publicError(error)},{status:503,headers:{'Cache-Control':'no-store'}});}
}
