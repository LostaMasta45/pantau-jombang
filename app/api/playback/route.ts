import {cameraById} from '@/lib/catalog';
import {cameraSession,publicError} from '@/lib/upstream';
import {streamHub} from '@/lib/stream-hub';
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
  try {
    const id = input.cameraId!;
    const monitorId = cameraById.get(id)!.monitorId;
    if (!streamHub.hasFreshLiveChannel(monitorId)) {
      await cameraSession(monitorId);
    }
    request.signal.throwIfAborted();
    const fps = input.fps === 5 ? 5 : 10;
    return Response.json({
      kind: 'mjpeg', src: `/api/live/${id}?fps=${fps}`,
      fallbackSrc: `/api/stream/${id}?mode=single`,
      checkedAt: new Date().toISOString(),
    }, {headers});
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException)?.code === 'MONITOR_MISSING';
    return Response.json({error:publicError(error), code:missing ? 'MONITOR_MISSING' : 'SOURCE_UNAVAILABLE'},
      {status:missing ? 404 : 503, headers});
  }
}
