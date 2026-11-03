import {cameraById} from '@/lib/catalog';
import {cameraSnapshot,publicSession} from '@/lib/upstream';
import {CAMERA_HEALTH_TTL,type CameraHealth} from '@/lib/camera-health';

export const runtime='nodejs';
export const maxDuration=60;
const cache=new Map<number,CameraHealth>();
const pending=new Map<number,Promise<CameraHealth>>();

function checkCamera(id:number){
  const cached=cache.get(id);
  if(cached&&Date.now()-cached.checkedAt<CAMERA_HEALTH_TTL)return Promise.resolve(cached);
  const existing=pending.get(id);if(existing)return existing;
  const task=(async()=>{
    let status:CameraHealth['status']='unavailable';
    // Confirm a failed snapshot once more before marking the map red.
    for(let attempt=0;attempt<2;attempt++){
      try{await cameraSnapshot(id,AbortSignal.timeout(16000));status='connected';break;}catch{/* Retry only this camera. */}
    }
    const result={status,checkedAt:Date.now()};cache.set(id,result);return result;
  })();
  pending.set(id,task);void task.finally(()=>pending.delete(id));return task;
}

export async function POST(request:Request){
  const headers={'Cache-Control':'private, no-store'};
  const origin=request.headers.get('origin');
  const host=request.headers.get('host')||new URL(request.url).host;
  if(origin){try{const incoming=new URL(origin);if(!['http:','https:'].includes(incoming.protocol)||incoming.host!==host)throw new Error();}catch{return Response.json({error:'Asal permintaan tidak valid.'},{status:403,headers});}}
  let ids:number[];
  try{
    if(Number(request.headers.get('content-length'))>1024)throw new Error();
    const input=await request.json();
    if(!Array.isArray(input?.ids)||input.ids.length<1||input.ids.length>4||!input.ids.every((id:unknown)=>Number.isInteger(id)&&cameraById.has(id as number)))throw new Error();
    ids=[...new Set<number>(input.ids)];
  }catch{return Response.json({error:'Pilih paling banyak empat kamera terdaftar.'},{status:400,headers});}
  try{await publicSession();}catch{return Response.json({error:'Sumber CCTV belum dapat diperiksa.'},{status:503,headers});}
  const entries=await Promise.all(ids.map(async id=>[id,await checkCamera(id)] as const));
  return Response.json({cameras:Object.fromEntries(entries)},{headers});
}
