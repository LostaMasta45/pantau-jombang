import 'server-only';
import {XMLParser,XMLValidator} from 'fast-xml-parser';
import {cameras} from '@/lib/catalog';
import {districtByCode,jombangBoundary,pointInRing,ringsIntersect,validPosition,villageByCode} from './regions';
import type {Position} from '@/lib/catalog';
import type {AlertData,ForecastData,ForecastSlot,WeatherAlert,WeatherMeta} from './types';

export const FORECAST_SOURCE='https://data.bmkg.go.id/prakiraan-cuaca/';
export const ALERT_SOURCE='https://data.bmkg.go.id/peringatan-dini-cuaca/';
const RSS='https://www.bmkg.go.id/alerts/nowcast/id';
type ObjectValue=Record<string,unknown>;
const object=(value:unknown):ObjectValue=>value&&typeof value==='object'&&!Array.isArray(value)?value as ObjectValue:{};
const list=(value:unknown):unknown[]=>value==null?[]:Array.isArray(value)?value:[value];
const str=(value:unknown)=>typeof value==='string'?value:'';
const numeric=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max?value:null;
const iso=(value:unknown)=>{const time=Date.parse(str(value));return Number.isFinite(time)?new Date(time).toISOString():null;};
// BMKG documents analysis_date without an offset as UTC. Never use server-local time.
const utc=(value:unknown)=>{const text=str(value).trim().replace(' ','T');return iso(text&& !/(Z|[+-]\d\d:\d\d)$/i.test(text)?text+'Z':text);};
function meta(sourceUrl:string,sourceUpdatedAt:string|null,status:WeatherMeta['status']='available'):WeatherMeta{return {source:'BMKG',sourceUrl,retrievedAt:new Date().toISOString(),sourceUpdatedAt,status};}

async function readSource(url:string,ttl:number,maxBytes:number,kind:'json'|'xml',fresh=false){
  let currentUrl=url;
  let response:Response|null=null;
  for(let hop=0;hop<3;hop++){
    response=await fetch(currentUrl,{...(fresh?{cache:'no-store' as const}:{next:{revalidate:ttl}}),signal:AbortSignal.timeout(9000),redirect:'manual',headers:{'User-Agent':'Pantau-Jombang/1.0 (+https://pantaujombang.web.id)',Accept:kind==='json'?'application/json':'application/xml, text/xml',...(fresh?{'Cache-Control':'no-cache'}:{})}});
    if(response.status>=300&&response.status<400){
      const loc=response.headers.get('location');
      if(!loc)throw new Error(`BMKG HTTP ${response.status}`);
      const next=new URL(loc,currentUrl);
      if(next.protocol!=='https:'||!/^(?:www\.|api\.|data\.)?bmkg\.go\.id$/i.test(next.hostname))throw new Error('Unexpected BMKG redirect host');
      currentUrl=next.href;
      continue;
    }
    break;
  }
  if(!response||!response.ok)throw new Error(`BMKG HTTP ${response?.status??'error'}`);
  if(!response.headers.get('content-type')?.toLowerCase().includes(kind))throw new Error('BMKG returned an unexpected content type');
  if(Number(response.headers.get('content-length')||0)>maxBytes)throw new Error('BMKG response exceeds limit');
  if(!response.body)throw new Error('BMKG response has no body');
  const reader=response.body.getReader();const chunks:Uint8Array[]=[];let bytes=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>maxBytes)throw new Error('BMKG response exceeds limit');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  return {text:Buffer.concat(chunks).toString('utf8')};
}

export function unavailableForecast(message='Prakiraan BMKG belum dapat dimuat. Coba lagi sebentar.'):ForecastData{return {meta:{...meta(FORECAST_SOURCE,null,'unavailable'),message},location:null,slots:[]};}
export async function getForecast(code:string):Promise<ForecastData>{
  const village=villageByCode.get(code);if(!village)throw new Error('Unknown Jombang village');
  const {text}=await readSource(`https://www.bmkg.go.id/publik/cuaca/${code}`,1800,512000,'json');
  const body=object(JSON.parse(text)),data=list(body.data).map(object);
  const record=data.find(item=>str(object(item.lokasi).adm4)===code);
  const location=object(record?.lokasi??body.lokasi);
  const position={lat:Number(location.lat),lng:Number(location.lon)};
  if(!record||str(location.adm4)!==code||str(location.adm2)!=='35.17'||!validPosition(position))throw new Error('BMKG location does not match requested village');
  let issuedAt:string|null=null;
  const slots:ForecastSlot[]=[];
  for(const raw of list(record.cuaca).flatMap(list)){
    const item=object(raw),time=iso(item.datetime)||utc(item.utc_datetime);
    if(!time||!str(item.weather_desc))continue;
    const analysis=utc(item.analysis_date);if(analysis&&(!issuedAt||analysis>issuedAt))issuedAt=analysis;
    slots.push({time,description:str(item.weather_desc).slice(0,120),temperature:numeric(item.t,-30,65),humidity:numeric(item.hu,0,100),windSpeed:numeric(item.ws,0,500),windDirection:str(item.wd).slice(0,8)||null});
  }
  slots.sort((a,b)=>a.time.localeCompare(b.time));
  const unique=slots.filter((slot,index)=>index===0||slot.time!==slots[index-1].time);
  if(!unique.length)throw new Error('BMKG forecast has no valid slots');
  const stale=Date.parse(unique.at(-1)!.time)+3*3600000<Date.now()||!issuedAt||Date.now()-Date.parse(issuedAt)>36*3600000||Date.parse(issuedAt)>Date.now()+5*60000;
  return {meta:{...meta(FORECAST_SOURCE,issuedAt,stale?'stale':'available'),...(stale?{message:'Prakiraan yang tersedia belum diperbarui. Perhatikan waktu berlakunya.'}:{})},location:{code,village:village.name,district:districtByCode.get(village.district)!.name,position},slots:unique};
}

function parseXml(text:string){
  if(/<!DOCTYPE|<!ENTITY/i.test(text)||XMLValidator.validate(text)!==true)throw new Error('Invalid BMKG XML');
  return object(new XMLParser({ignoreAttributes:true,removeNSPrefix:true,parseTagValue:false,trimValues:true,processEntities:true}).parse(text));
}
function officialCapUrl(value:unknown){
  try{const url=new URL(str(value));return url.origin==='https://www.bmkg.go.id'&&/^\/alerts\/nowcast\/id\/[A-Za-z0-9_-]+_alert\.xml$/.test(url.pathname)&&!url.search&&!url.hash?url.href:null;}catch{return null;}
}
function parsePolygon(value:unknown):Position[]{
  const points=str(value).trim().split(/\s+/).map(pair=>{const [lat,lng]=pair.split(',').map(Number);return {lat,lng};});
  return points.length>=3&&points.length<=10000&&points.every(validPosition)?points:[];
}
export function unavailableAlerts():AlertData{return {meta:{...meta(ALERT_SOURCE,null,'unavailable'),message:'Peringatan BMKG belum dapat diperiksa. Ini tidak berarti tidak ada peringatan.'},alerts:[]};}

let alertCache:{data:AlertData;expires:number}|null=null;
let lastCompleteAlerts:AlertData|null=null;
let alertRequest:Promise<AlertData>|null=null;

export function getAlerts():Promise<AlertData>{
  if(alertCache&&alertCache.expires>Date.now())return Promise.resolve(alertCache.data);
  if(alertRequest)return alertRequest;
  alertRequest=readAlerts().then(data=>{
    if(data.meta.status==='available')lastCompleteAlerts=data;
    alertCache={data,expires:Date.now()+(data.meta.status==='available'?60000:15000)};
    return data;
  }).catch(error=>{
    if(!lastCompleteAlerts||Date.now()-Date.parse(lastCompleteAlerts.meta.retrievedAt)>10*60000)throw error;
    const data:AlertData={...lastCompleteAlerts,meta:{...lastCompleteAlerts.meta,status:'stale',message:'Koneksi ke BMKG sedang terganggu. Ini data pemeriksaan terakhir; coba perbarui untuk memastikan status terkini.'}};
    alertCache={data,expires:Date.now()+15000};
    return data;
  }).finally(()=>{alertRequest=null;});
  return alertRequest;
}

async function readAlerts():Promise<AlertData>{
  // Validate a network response every minute instead of reusing a cached HTTP Date.
  const feed=await readSource(RSS,60,256000,'xml',true);
  const channel=object(object(parseXml(feed.text).rss).channel);
  if(!Object.keys(channel).length)throw new Error('BMKG RSS channel is missing');
  const feedTime=iso(channel.lastBuildDate)||iso(channel.pubDate);
  const candidates=list(channel.item).map(object).filter(item=>/Jawa\s*Timur|Jatim/i.test(str(item.title))||/\/CJT[^/]*_alert\.xml$/.test(str(item.link)));
  const urls=[...new Set(candidates.map(item=>officialCapUrl(item.link)).filter((url):url is string=>!!url))];
  const incomplete=urls.length!==new Set(candidates.map(item=>str(item.link))).size||urls.length>8;
  const results=await Promise.allSettled(urls.slice(0,8).map(async url=>({url,raw:object(parseXml((await readSource(url,60,2000000,'xml',true)).text).alert)})));
  const documents=results.flatMap(result=>result.status==='fulfilled'?[result.value]:[]).sort((a,b)=>str(a.raw.sent).localeCompare(str(b.raw.sent)));
  const suppressed=new Set<string>();
  for(const {raw} of documents){
    if(str(raw.status)!=='Actual'||str(raw.scope)!=='Public')continue;
    if(!['Update','Cancel'].includes(str(raw.msgType)))continue;
    for(const reference of str(raw.references).split(/\s+/)){const id=reference.split(',')[1];if(id)suppressed.add(id);}
  }
  const now=Date.now(),alerts:WeatherAlert[]=[];let invalid=false;
  for(const {url,raw} of documents){
    if(str(raw.status)!=='Actual'||str(raw.scope)!=='Public'||str(raw.msgType)==='Cancel'||suppressed.has(str(raw.identifier)))continue;
    const info=list(raw.info).map(object).find(item=>/^id(?:-|$)/i.test(str(item.language)))||object(list(raw.info)[0]);
    const sentAt=iso(raw.sent),startsAt=iso(info.effective)||sentAt,expiresAt=iso(info.expires);
    if(!sentAt||!startsAt||!expiresAt||!str(raw.identifier)||Date.parse(expiresAt)<=Date.parse(startsAt)){invalid=true;continue;}
    if(Date.parse(expiresAt)<=now)continue;
    const areas=list(info.area).map(object);
    const polygons=areas.flatMap(area=>list(area.polygon).map(parsePolygon)).filter(ring=>ring.length);
    const intersects=polygons.some(ring=>ringsIntersect(ring,jombangBoundary));
    // Name-only fallback must name the regency, never a bare Kecamatan Jombang.
    const explicitlyJombang=/kab(?:upaten|\.)?\s+jombang/i.test([str(info.description),...areas.map(area=>str(area.areaDesc))].join(' '));
    if(!intersects&&!explicitlyJombang)continue;
    const matched=polygons.filter(ring=>ringsIntersect(ring,jombangBoundary));
    alerts.push({id:str(raw.identifier),sentAt,startsAt,expiresAt,headline:str(info.headline)||str(info.event),description:str(info.description),instruction:str(info.instruction),severity:str(info.severity),certainty:str(info.certainty),sourceUrl:url,polygons:matched,cameraIds:cameras.filter(camera=>camera.position&&(camera.positionStatus==='source'||camera.positionStatus==='verified')&&pointInRing(camera.position,jombangBoundary)&&matched.some(ring=>pointInRing(camera.position!,ring))).map(camera=>camera.id)});
  }
  const failed=incomplete||invalid||results.some(result=>result.status==='rejected');
  return {meta:{...meta(ALERT_SOURCE,feedTime,failed?'partial':'available'),...(failed?{message:'Sebagian peringatan belum dapat diperiksa. Daftar ini mungkin belum lengkap.'}:{})},alerts:alerts.sort((a,b)=>b.sentAt.localeCompare(a.sentAt))};
}

