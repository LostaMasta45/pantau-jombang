import https from 'node:https';
import tls from 'node:tls';

export const SOURCE_HOST='cctv.jombangkab.go.id';
// Observed 2 Nov 2026 through both Windows Schannel and Node TLS. Public
// certificate, not a secret. Only this exact expired leaf gets a short grace
// period; renewed certificates must pass normal CA + hostname verification.
const PIN='43:E8:F6:60:95:57:E8:0E:FD:9D:FF:1D:EA:44:48:D9:11:49:3C:6F:2B:FC:11:90:34:7A:DB:02:41:9F:FE:FE';
const GRACE_END=Date.UTC(2026,11,2);
export function acceptsSourceCertificate(authorized:boolean,error:string|null,certificate:tls.PeerCertificate,now=Date.now()){
  if(tls.checkServerIdentity(SOURCE_HOST,certificate))return false;
  if(authorized)return true;
  return now<GRACE_END&&error==='CERT_HAS_EXPIRED'&&certificate.fingerprint256===PIN;
}
export const sourceAgent=new https.Agent({keepAlive:true,maxSockets:6,maxFreeSockets:2});
sourceAgent.createConnection=((_options,callback)=>{
  // Agent receives the socket only AFTER verification; no HTTP request or public
  // session token is written to an unverified peer. Never a global TLS override.
  const socket=tls.connect({port:443,host:SOURCE_HOST,servername:SOURCE_HOST,rejectUnauthorized:false});
  let done=false;
  const finish=(error:Error|null)=>{if(done)return;done=true;if(error){socket.destroy();callback?.(error,socket);}else callback?.(null,socket);};
  socket.once('secureConnect',()=>{
    if(!acceptsSourceCertificate(socket.authorized,String(socket.authorizationError||'')||null,socket.getPeerCertificate())){
      const error=Object.assign(new Error('Source certificate identity could not be verified'),{code:'SOURCE_CERTIFICATE_REJECTED'});finish(error);return;
    }
    finish(null);
  });
  socket.once('error',finish);socket.setTimeout(14000,()=>socket.destroy(new Error('Source TLS connection timed out')));
  return undefined;
}) as typeof sourceAgent.createConnection;
