import 'server-only';
import https from 'node:https';
import type { IncomingMessage } from 'node:http';
import {createHash} from 'node:crypto';

const HOST='cctv.jombangkab.go.id';
const diagnostic = process.env.NODE_ENV === 'development' && process.env.CCTV_LOCAL_DIAGNOSTIC_TLS === '1';
const agent=new https.Agent({keepAlive:true,maxSockets:6,rejectUnauthorized:!diagnostic});
type Session={token:string;expires:number};
const cache=globalThis as typeof globalThis & {cctvSession?:Session;cctvPending?:Promise<Session>};

export function upstream(path:string,signal?:AbortSignal):Promise<IncomingMessage> {
  if(!path.startsWith('/v1/php/login.php')&&!path.startsWith('/zm/cgi-bin/nph-zms?')) throw new Error('Upstream path unavailable');
  return new Promise((resolve,reject)=>{
    const req=https.get({hostname:HOST,port:443,path,agent,signal,headers:{'Referer':`https://${HOST}/v1/`,'X-Requested-With':'XMLHttpRequest','User-Agent':'Pantau-Jombang-Local/0.1'}},resolve);
    req.setTimeout(14000,()=>req.destroy(new Error('Sumber CCTV tidak merespons.')));
    req.once('error',reject);
  });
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

export async function cameraSnapshot(id:number,signal?:AbortSignal){
  const session=await publicSession();
  const params=new URLSearchParams({monitor:String(id),mode:'single',scale:'100',token:session.token});
  const r=await upstream('/zm/cgi-bin/nph-zms?'+params,signal);
  if(r.statusCode!==200){if(r.statusCode===401||r.statusCode===403)forgetSession();r.destroy();throw new Error('Camera unavailable');}
  if(!String(r.headers['content-type']).startsWith('image/jpeg')){r.destroy();throw new Error('Invalid image');}
  const chunks:Buffer[]=[];let size=0;
  for await(const chunk of r){size+=chunk.length;if(size>8_000_000){r.destroy();throw new Error('Image too large');}chunks.push(Buffer.from(chunk));}
  const body=Buffer.concat(chunks);
  if(body[0]!==255||body[1]!==216||body[body.length-2]!==255||body[body.length-1]!==217)throw new Error('Invalid JPEG');
  if(createHash('sha256').update(body).digest('hex')==='f5e0f1d9b1d5b3c83d1a6de1fb9e317534484eb28e613c849ebc19cb6c50f8e2')throw new Error('Camera placeholder');
  return body;
}

export function publicError(error:unknown){
  const code=(error as NodeJS.ErrnoException)?.code;
  if(code&&['CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY'].includes(code))return 'Sertifikat koneksi sumber CCTV perlu diperbarui oleh pengelola. Coba lagi setelah sumber pulih.';
  return 'Gambar dari sumber CCTV belum tersedia. Coba lagi atau pilih kamera lain.';
}
