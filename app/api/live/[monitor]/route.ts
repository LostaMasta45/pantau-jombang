import {cameraIds} from '@/lib/catalog';
import {upstream,publicSession,publicError,cameraPlaceholder,forgetSession} from '@/lib/upstream';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(request:Request,{params}:{params:Promise<{monitor:string}>}){
  const {monitor}=await params;
  const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
  if(!/^\d{1,4}$/.test(monitor)||!cameraIds.has(Number(monitor)))return Response.json({error:'Kamera tidak terdaftar.'},{status:404,headers});
  const signal=AbortSignal.any([request.signal,AbortSignal.timeout(17000)]);
  let activeSource:Awaited<ReturnType<typeof upstream>>|null=null;
  try{
    const session=await publicSession();signal.throwIfAborted();
    const query=new URLSearchParams({monitor,token:session.token});
    const settings=new URL(request.url).searchParams;
    if(settings.get('fps')==='5')query.set('maxfps','5');
    else if(settings.get('capture')==='1')query.set('maxfps','10');
    let source:Awaited<ReturnType<typeof upstream>>|null=null;
    let iterator:AsyncIterator<Buffer>|null=null;
    let initial=Buffer.alloc(0);let verified=false;let contentType='';
    for(let attempt=0;attempt<2&&!verified;attempt++){
      signal.throwIfAborted();
      activeSource?.destroy();
      source=await upstream('/zm/cgi-bin/nph-zms?'+query,signal);
      activeSource=source;
      contentType=String(source.headers['content-type']||'');
      if(source.statusCode!==200||!contentType.startsWith('multipart/x-mixed-replace')){if(source.statusCode===401||source.statusCode===403)forgetSession();source.destroy();throw new Error('Source stream unavailable');}
      // Verify the first complete frame before exposing a stream as live. Reject
      // the source's known black/error frame rather than displaying it as video.
      iterator=source[Symbol.asyncIterator]();initial=Buffer.alloc(0);
      try{
        while(!verified){
          const chunk=await iterator.next();if(chunk.done)throw new Error('Source ended before first frame');
          initial=Buffer.concat([initial,Buffer.from(chunk.value)]);if(initial.length>8_000_000)throw new Error('First frame too large');
          const start=initial.indexOf(Buffer.from([255,216]));const end=start<0?-1:initial.indexOf(Buffer.from([255,217]),start+2);
          if(end>=0){if(cameraPlaceholder(initial.subarray(start,end+2)))throw new Error('Camera placeholder');verified=true;}
        }
      }catch(frameError){
        source.destroy();
        if(signal.aborted||attempt===1||(frameError as Error)?.message==='Camera placeholder')throw frameError;
      }
    }
    const verifiedSource=source!;const verifiedIterator=iterator!;
    let cancelled=false;let first=true;let bytes=initial.length;
    const body=new ReadableStream<Uint8Array>({
      async pull(controller){
        if(cancelled)return;
        if(first){first=false;controller.enqueue(new Uint8Array(initial));initial=Buffer.alloc(0);return;}
        try{const chunk=await verifiedIterator.next();if(cancelled)return;if(!chunk.done)bytes+=chunk.value.length;
          if(chunk.done||bytes>48_000_000){verifiedSource.destroy();controller.close();return;}
          controller.enqueue(new Uint8Array(chunk.value));
        }catch{verifiedSource.destroy();if(!cancelled)controller.close();}
      },
      cancel(){cancelled=true;verifiedSource.destroy();},
    });
    return new Response(body,{headers:{...headers,'Content-Type':contentType,'X-Accel-Buffering':'no'}});
  }catch(error){activeSource?.destroy();return Response.json({error:publicError(error)},{status:503,headers});}
}
