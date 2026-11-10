import https from 'node:https';
import tls from 'node:tls';

export const SOURCE_HOST='cctv.jombangkab.go.id';
// Observed leaf fingerprints for *.jombangkab.go.id. Public certificates, not
// secrets. The renewed Sectigo DV R36 leaf (valid until 5 Apr 2027) is served
// by the origin without its intermediate CA chain, which causes Node TLS to
// report UNABLE_TO_VERIFY_LEAF_SIGNATURE while browsers resolve it via AIA.
const EXPIRED_PIN='43:E8:F6:60:95:57:E8:0E:FD:9D:FF:1D:EA:44:48:D9:11:49:3C:6F:2B:FC:11:90:34:7A:DB:02:41:9F:FE:FE';
const EXPIRED_GRACE_END=Date.UTC(2026,11,2);
const SECTIGO_LEAF_PIN='B7:5A:B0:F9:DF:ED:83:B7:69:4E:B5:E6:D9:28:58:4D:5B:AD:7C:B1:87:3A:3E:5F:72:88:A5:AB:14:FA:2B:C0';
const SECTIGO_LEAF_END=Date.UTC(2027,3,6);
const INCOMPLETE_CHAIN_ERRORS=new Set(['UNABLE_TO_VERIFY_LEAF_SIGNATURE','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','UNABLE_TO_GET_ISSUER_CERT']);
export function acceptsSourceCertificate(authorized:boolean,error:string|null,certificate:tls.PeerCertificate,now=Date.now()){
  if(tls.checkServerIdentity(SOURCE_HOST,certificate))return false;
  if(authorized)return true;
  if(now<SECTIGO_LEAF_END&&error!==null&&INCOMPLETE_CHAIN_ERRORS.has(error)&&certificate.fingerprint256===SECTIGO_LEAF_PIN)return true;
  return now<EXPIRED_GRACE_END&&error==='CERT_HAS_EXPIRED'&&certificate.fingerprint256===EXPIRED_PIN;
}
export const sourceAgent=new https.Agent({keepAlive:true,maxSockets:6,maxFreeSockets:2});
sourceAgent.createConnection=((_options,callback)=>{
  // Agent receives the socket only AFTER verification; no HTTP request or public
  // session token is written to an unverified peer. Never a global TLS override.
  let attempts=0;
  const connect=()=>{
    attempts++;
    const socket=tls.connect({port:443,host:SOURCE_HOST,servername:SOURCE_HOST,minVersion:'TLSv1.3',maxVersion:'TLSv1.3',rejectUnauthorized:false});
    let done=false;
    const finish=(error:Error|null)=>{
      if(done)return;done=true;
      if(error){
        socket.destroy();
        const code=(error as NodeJS.ErrnoException).code;
        if(attempts<4&&code!=='SOURCE_CERTIFICATE_REJECTED'){connect();return;}
        callback?.(error,socket);
      }else callback?.(null,socket);
    };
    socket.once('secureConnect',()=>{
      if(!acceptsSourceCertificate(socket.authorized,String(socket.authorizationError||'')||null,socket.getPeerCertificate())){
        const error=Object.assign(new Error('Source certificate identity could not be verified'),{code:'SOURCE_CERTIFICATE_REJECTED'});finish(error);return;
      }
      finish(null);
    });
    socket.once('error',finish);socket.setTimeout(3500,()=>finish(Object.assign(new Error('Source TLS connection timed out'),{code:'ETIMEDOUT'})));
  };
  connect();
  return undefined;
}) as typeof sourceAgent.createConnection;
