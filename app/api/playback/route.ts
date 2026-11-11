import {cameraById} from '@/lib/catalog';
import {publicSession,publicError,cameraSnapshot,cameraStreamFrame} from '@/lib/upstream';
export const runtime='nodejs';
export const maxDuration=20;
export async function POST(request:Request){
  const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'};
  const origin=request.headers.get('origin');
  const host=request.headers.get('host')||new URL(request.url).host;
  if(origin){try{const incoming=new URL(origin);if(!['http:','https:'].includes(incoming.protocol)||incoming.host!==host)throw new Error();}catch{return Response.json({error:'Permintaan harus berasal dari aplikasi ini.'},{status:403,headers});}}
  let input:{cameraId?:number;fps?:number};
  try{if(Number(request.headers.get('content-length'))>1024)throw new Error();input=await request.json();if(!input||typeof input!=='object'||Array.isArray(input))throw new Error();}catch{return Response.json({error:'Permintaan kamera tidak valid.'},{status:400,headers});}
  if(!Number.isInteger(input.cameraId)||!cameraById.has(input.cameraId!))return Response.json({error:'Kamera tidak terdaftar.'},{status:404,headers});
  try{
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(17000)]);
    // The source's live and still endpoints can fail independently. Verify live
    // first; a working still image remains usable with an honest periodic label.
    let framesOnly=false;
    try{await cameraStreamFrame(input.cameraId!,AbortSignal.any([signal,AbortSignal.timeout(8000)]));}
    catch(streamError){
      try{await cameraSnapshot(input.cameraId!,signal);framesOnly=true;}
      catch(snapshotError){throw (streamError as Error)?.message==='Camera placeholder'?streamError:snapshotError;}
    }
    const session=await publicSession();
    signal.throwIfAborted();
    const camera=cameraById.get(input.cameraId!)!;
    const query=new URLSearchParams({monitor:String(camera.id),token:session.token});
    if(input.fps===5)query.set('maxfps','5');
    return Response.json({kind:'mjpeg',src:'https://cctv.jombangkab.go.id/zm/cgi-bin/nph-zms?'+query,fallbackSrc:`/api/stream/${camera.id}?mode=single`,framesOnly,expiresAt:session.expires,checkedAt:new Date().toISOString()},{headers});
  }catch(error){return Response.json({error:publicError(error),code:'SOURCE_UNAVAILABLE'},{status:503,headers});}
}
