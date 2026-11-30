import https from 'node:https';
import type { IncomingMessage } from 'node:http';
import {createHash} from 'node:crypto';
import {sourceAgent} from '@/lib/source-tls';

const HOST='cctv.jombangkab.go.id';
type Session={token:string;expires:number};
const cache=globalThis as typeof globalThis & {cctvSession?:Session;cctvPending?:Promise<Session>};

export async function upstream(path:string,signal?:AbortSignal):Promise<IncomingMessage> {
  if(!path.startsWith('/v1/php/login.php')&&!path.startsWith('/zm/cgi-bin/nph-zms?')) throw new Error('Upstream path unavailable');
  let lastError:unknown;
  for(let attempt=0;attempt<2;attempt++){
    signal?.throwIfAborted();
    try{
      return await new Promise<IncomingMessage>((resolve,reject)=>{
        const req=https.get({hostname:HOST,port:443,path,agent:sourceAgent,signal,headers:{'Referer':`https://${HOST}/v1/`,'X-Requested-With':'XMLHttpRequest','User-Agent':'Pantau-Jombang/0.2'}},resolve);
        req.setTimeout(10000,()=>req.destroy(Object.assign(new Error('Sumber CCTV tidak merespons.'),{code:'ETIMEDOUT'})));
        req.once('error',reject);
      });
    }catch(error){
      lastError=error;
      const code=(error as NodeJS.ErrnoException)?.code;
      if(signal?.aborted||code==='SOURCE_CERTIFICATE_REJECTED'||attempt===1)throw error;
    }
  }
  throw lastError;
}

export async function publicSession(signal?:AbortSignal):Promise<Session> {
  if(cache.cctvSession && cache.cctvSession.expires>Date.now()+120000) return cache.cctvSession;
  if(cache.cctvPending) return cache.cctvPending;
  // Shared token acquisition must not inherit one viewer's cancellation.
  cache.cctvPending=(async()=>{
    const r=await upstream('/v1/php/login.php',AbortSignal.timeout(16000));
    if(r.statusCode!==200){r.destroy();throw new Error('Sesi publik CCTV belum tersedia.');}
    const chunks:Buffer[]=[];let size=0;
    for await(const chunk of r){size+=chunk.length;if(size>65536){r.destroy();throw new Error('Unexpected session response');}chunks.push(Buffer.from(chunk));}
    const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(data.host!==`https://${HOST}`||typeof data.token!=='string'||data.token.length>8192) throw new Error('Sesi publik CCTV tidak valid.');
    let expires=Date.now()+300000;
    try{const claim=JSON.parse(Buffer.from(data.token.split('.')[1],'base64url').toString());if(typeof claim.exp==='number') expires=Math.min(claim.exp*1000,Date.now()+7200000);}catch{/* bound cache lifetime */}
    const session={token:data.token,expires};cache.cctvSession=session;return session;
  })();
  try{return await cache.cctvPending;}finally{delete cache.cctvPending;}
}

export function forgetSession(){delete cache.cctvSession;}
// ZoneMinder can return HTTP 200 and a valid JPEG containing an error message.
// Match observed error images, never reject legitimate dark/night scenes.
const cameraErrorFrames=new Set(['f5e0f1d9b1d5b3c83d1a6de1fb9e317534484eb28e613c849ebc19cb6c50f8e2','9fdd230c44531e76a31cfb82ac955dcf2dda25f2ef2fc41028920ac813501163','93b32084a341869c6cf796865995e81569b68fc01656e0ebe814f4196de1f011']);
export function cameraPlaceholder(body:Buffer){return cameraErrorFrames.has(createHash('sha256').update(body).digest('hex'));}

/** Verify a real frame from the live endpoint, then release the probe connection. */
export async function cameraStreamFrame(id:number,signal?:AbortSignal){
  let lastError:unknown;
  for(let attempt=0;attempt<2;attempt++){
    signal?.throwIfAborted();
    let r:IncomingMessage|null=null;
    try{
      const session=await publicSession();
      signal?.throwIfAborted();
      const params=new URLSearchParams({monitor:String(id),maxfps:'5',token:session.token});
      r=await upstream('/zm/cgi-bin/nph-zms?'+params,signal);
      if(r.statusCode!==200){if(r.statusCode===401||r.statusCode===403)forgetSession();throw new Error('Camera unavailable');}
      if(!String(r.headers['content-type']).startsWith('multipart/x-mixed-replace'))throw new Error('Invalid stream');
      let initial=Buffer.alloc(0);
      for await(const chunk of r){
        initial=Buffer.concat([initial,Buffer.from(chunk)]);
        if(initial.length>8_000_000)throw new Error('First frame too large');
        const start=initial.indexOf(Buffer.from([255,216]));
        const end=start<0?-1:initial.indexOf(Buffer.from([255,217]),start+2);
        if(end<0)continue;
        const frame=initial.subarray(start,end+2);
        if(cameraPlaceholder(frame))throw new Error('Camera placeholder');
        return frame;
      }
      throw new Error('Source ended before first frame');
    }catch(error){
      lastError=error;
      if(signal?.aborted||attempt===1||(error as Error)?.message==='Camera placeholder')throw error;
    }finally{r?.destroy();}
  }
  throw lastError;
}

export async function cameraSnapshot(id:number,signal?:AbortSignal,attempts=2){
  let lastError:unknown;
  for(let attempt=0;attempt<attempts;attempt++){
    signal?.throwIfAborted();
    let r:IncomingMessage|null=null;
    try{
      const session=await publicSession();
      signal?.throwIfAborted();
      const params=new URLSearchParams({monitor:String(id),mode:'single',scale:'100',token:session.token});
      r=await upstream('/zm/cgi-bin/nph-zms?'+params,signal);
      if(r.statusCode!==200){if(r.statusCode===401||r.statusCode===403){forgetSession();throw Object.assign(new Error('Source authentication unavailable'),{code:'SOURCE_AUTH'});}throw new Error('Camera unavailable');}
      if(!String(r.headers['content-type']).startsWith('image/jpeg')){r.destroy();throw new Error('Invalid image');}
      const chunks:Buffer[]=[];let size=0;
      for await(const chunk of r){size+=chunk.length;if(size>8_000_000){r.destroy();throw new Error('Image too large');}chunks.push(Buffer.from(chunk));}
      const body=Buffer.concat(chunks);
      if(body[0]!==255||body[1]!==216||body[body.length-2]!==255||body[body.length-1]!==217)throw new Error('Invalid JPEG');
      if(cameraPlaceholder(body))throw new Error('Camera placeholder');
      return body;
    }catch(error){
      r?.destroy();
      lastError=error;
      if(signal?.aborted||attempt===attempts-1||(error as Error)?.message==='Camera placeholder'||(error as NodeJS.ErrnoException)?.code==='SOURCE_AUTH')throw error;
    }finally{
      r?.destroy();
    }
  }
  throw lastError;
}

export function publicError(error:unknown){
  if((error as Error)?.message==='Camera placeholder')return 'Kamera pada sumber CCTV sedang tidak mengirim gambar. Coba lagi nanti atau pilih kamera lain.';
  const code=(error as NodeJS.ErrnoException)?.code;
  if(code&&['CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY'].includes(code))return 'Sertifikat koneksi sumber CCTV perlu diperbarui oleh pengelola. Coba lagi setelah sumber pulih.';
  return 'Gambar dari sumber CCTV belum tersedia. Coba lagi atau pilih kamera lain.';
}
