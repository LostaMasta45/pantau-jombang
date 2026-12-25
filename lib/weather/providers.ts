import 'server-only';
import {inJombang} from './regions';
import type {Position} from '@/lib/catalog';
import type {ForecastData,ForecastSlot,RadarData,RainFrame} from './types';
import {RAIN_COLOR_SCHEME,RAIN_MAX_NATIVE_ZOOM,RAIN_TILE_STYLE} from './rain-palette';
import {BMKG_RAIN_ATTRIBUTION,BMKG_RAIN_IMAGE_URL,getBmkgRainHistory,renderBmkgRainTile,sampleBmkgRainAt} from './bmkg-rain';
import {RAINVIEWER_ATTRIBUTION,RAINVIEWER_SOURCE_URL,getRainViewerHistory,renderRainViewerTile,sampleRainViewerAt} from './rainviewer-radar';

const OPEN_METEO='https://api.open-meteo.com/v1/forecast';
const LIBRE='https://api.librewxr.net';
export const LIBRE_ATTRIBUTION='LibreWXR · NOAA Enterprise Rain Rate / Open-Meteo';
export const COMBINED_RAIN_ATTRIBUTION=`${BMKG_RAIN_ATTRIBUTION} · Prakiraan: LibreWXR`;
type Json=Record<string,unknown>;
const object=(value:unknown):Json=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Json:{};
const array=(value:unknown):unknown[]=>Array.isArray(value)?value:[];
const number=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max?value:null;
const iso=(value:unknown)=>{if(typeof value!=='string')return null;const date=Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(value)?value:value+'Z');return Number.isFinite(date)?new Date(date).toISOString():null;};

export async function providerBytes(url:string,ttl:number,limit:number,accept:string,timeout=8000){
  const response=await fetch(url,{next:{revalidate:ttl},signal:AbortSignal.timeout(timeout),redirect:'error',headers:{Accept:accept}});
  if(!response.ok)throw new Error(`Weather source HTTP ${response.status}`);
  const type=response.headers.get('content-type')||'';
  if(!type.includes(accept))throw new Error('Unexpected weather source format');
  if(Number(response.headers.get('content-length')||0)>limit||!response.body)throw new Error('Invalid weather source size');
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw new Error('Weather source exceeds size limit');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  return Buffer.concat(chunks);
}
async function json(url:string,ttl:number,timeout=8000){return object(JSON.parse((await providerBytes(url,ttl,512000,'application/json',timeout)).toString('utf8')));}

export function weatherDescription(code:number|null){
  if(code===0)return 'Cerah';if(code===1)return 'Cerah berawan';if(code===2)return 'Berawan sebagian';if(code===3)return 'Berawan';
  if(code===45||code===48)return 'Berkabut';if(code!==null&&code>=51&&code<=57)return 'Gerimis';
  if(code===61)return 'Hujan ringan';if(code===63)return 'Hujan sedang';if(code===65)return 'Hujan lebat';
  if(code===66||code===67)return 'Hujan membeku';if(code!==null&&code>=71&&code<=77)return 'Salju';
  if(code===80)return 'Hujan lokal ringan';if(code===81)return 'Hujan lokal sedang';if(code===82)return 'Hujan lokal lebat';
  if(code===85||code===86)return 'Hujan salju';if(code!==null&&code>=95)return 'Hujan petir';return 'Cuaca belum diketahui';
}
function direction(value:unknown){const degrees=number(value,0,360);return degrees===null?null:['U','TL','T','TG','S','BD','B','BL'][Math.round(degrees/45)%8];}
function slot(time:string,data:Json,index?:number):ForecastSlot{
  const field=(name:string)=>index===undefined?data[name]:array(data[name])[index];
  const weatherCode=number(field('weather_code'),0,99);
  return {time,description:weatherDescription(weatherCode),temperature:number(field('temperature_2m'),-50,65),humidity:number(field('relative_humidity_2m'),0,100),windSpeed:number(field('wind_speed_10m'),0,500),windDirection:direction(field('wind_direction_10m')),rainChance:number(field('precipitation_probability'),0,100),precipitation:number(field('precipitation'),0,2000),weatherCode};
}
export function unavailablePointForecast():ForecastData{return {meta:{source:'Open-Meteo',sourceUrl:'https://open-meteo.com/',retrievedAt:new Date().toISOString(),sourceUpdatedAt:null,status:'unavailable',message:'Prakiraan sekitar lokasi belum dapat dimuat. Coba lagi sebentar.'},location:null,slots:[],intervalMinutes:60};}
export async function getPointForecast(point:Position):Promise<ForecastData>{
  if(!inJombang(point))throw new Error('Point outside Jombang');
  const latitude=point.lat.toFixed(4),longitude=point.lng.toFixed(4);
  const variables='temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m';
  const url=new URL(OPEN_METEO);url.search=new URLSearchParams({latitude,longitude,timezone:'UTC',forecast_days:'3',past_hours:'1',current:variables,hourly:variables+',precipitation_probability'}).toString();
  const [body,satResult]=await Promise.all([
    json(url.href,900),
    sampleRainViewerAt(point).catch(()=>null).then(rv=>rv??sampleBmkgRainAt(point).catch(()=>null)),
  ]);
  const hourly=object(body.hourly),current=object(body.current);
  const start=Math.floor(Date.now()/3600000)*3600000,end=start+72*3600000;
  const times=array(hourly.time),slots=times.flatMap((value,index)=>{const time=iso(value);return time&&Date.parse(time)>=start&&Date.parse(time)<end?[slot(time,hourly,index)]:[];}).sort((a,b)=>a.time.localeCompare(b.time)).filter((item,index,all)=>index===0||item.time!==all[index-1].time).slice(0,72);
  const currentTime=iso(current.time);
  const gridLat=number(body.latitude,-90,90),gridLng=number(body.longitude,-180,180);
  if(!slots.length||!currentTime||gridLat===null||gridLng===null)throw new Error('Incomplete Open-Meteo forecast');
  const age=Date.now()-Date.parse(currentTime),stale=age>2*3600000||age< -5*60000;
  return {meta:{source:'Open-Meteo',sourceUrl:'https://open-meteo.com/',retrievedAt:new Date().toISOString(),sourceUpdatedAt:currentTime,status:stale?'stale':'available',...(stale?{message:'Waktu estimasi model belum mutakhir. Perhatikan jam data.'}:{})},location:{code:`${latitude},${longitude}`,village:'Sekitar lokasi pilihan',district:'Kabupaten Jombang',position:point},gridPosition:{lat:gridLat,lng:gridLng},current:slot(currentTime,current),satelliteRain:satResult,slots,intervalMinutes:60,model:'Prakiraan model cuaca · Open-Meteo Best Match'};
}

export function unavailableRain():RadarData{return {meta:{source:'BMKG',sourceUrl:BMKG_RAIN_IMAGE_URL,retrievedAt:new Date().toISOString(),sourceUpdatedAt:null,status:'unavailable',message:'Peta estimasi hujan belum dapat dimuat. Prakiraan dan CCTV tetap dapat digunakan.'},enabled:false,interpretationEnabled:false,frames:[],cameraIndicators:[],attribution:BMKG_RAIN_ATTRIBUTION,maxNativeZoom:RAIN_MAX_NATIVE_ZOOM};}

async function readLibreFrames():Promise<{generated:number;past:RainFrame[];forecast:RainFrame[]}|null>{
  try{
    const body=await json(LIBRE+'/public/weather-maps.json',60,5000);
    if(body.host!==LIBRE)return null;
    const generated=number(body.generated,1,Date.now()/1000+300);if(generated===null)return null;
    const radar=object(body.radar),now=Date.now()/1000;
    const read=(items:unknown,kind:RainFrame['kind']):RainFrame[]=>array(items).flatMap(value=>{
      const item=object(value),stamp=number(item.time,now-4*3600,now+2*3600);
      if(stamp===null||!Number.isInteger(stamp)||item.path!==`/v2/radar/${stamp}`)return [];
      if(kind==='past'&&stamp>now+120)return [];
      return [{id:String(stamp),time:new Date(stamp*1000).toISOString(),kind,source:'librewxr',tileUrl:`/api/weather/radar/frame/${stamp}/{z}/{x}/{y}?style=${RAIN_TILE_STYLE}`}];
    });
    return {
      generated,
      past:read(radar.past,'past').slice(-12),
      forecast:read(radar.nowcast,'forecast').slice(0,6),
    };
  }catch{
    return null;
  }
}

export async function getRainFrames():Promise<RadarData>{
  const now=Date.now()/1000;
  const [rv,bmkg,libre]=await Promise.all([
    getRainViewerHistory().catch(()=>({frames:[],latestStamp:null,generated:null})),
    getBmkgRainHistory().catch(()=>({frames:[],latestStamp:null})),
    readLibreFrames(),
  ]);

  const rvFresh=rv.latestStamp!==null&&now-rv.latestStamp<=45*60;
  if(rvFresh&&rv.frames.length){
    const past:RainFrame[]=rv.frames.map(item=>({
      id:item.id,
      time:item.time,
      kind:'past',
      source:'rainviewer',
      tileUrl:`/api/weather/radar/frame/${item.id}/{z}/{x}/{y}?style=${RAIN_TILE_STYLE}`,
    }));
    const age=now-rv.latestStamp!;
    const stale=age>25*60;
    return {
      meta:{
        source:'RainViewer',
        sourceUrl:RAINVIEWER_SOURCE_URL,
        retrievedAt:new Date().toISOString(),
        sourceUpdatedAt:new Date(rv.latestStamp!*1000).toISOString(),
        status:stale?'stale':'available',
        ...(stale?{message:'Citra radar cuaca sedikit terlambat diperbarui. Perhatikan jam frame.'}:{}),
      },
      enabled:true,
      interpretationEnabled:false,
      frames:past,
      attribution:RAINVIEWER_ATTRIBUTION,
      maxNativeZoom:RAIN_MAX_NATIVE_ZOOM,
      cameraIndicators:[],
    };
  }

  const bmkgFresh=bmkg.latestStamp!==null&&now-bmkg.latestStamp<=45*60;
  if(bmkgFresh&&bmkg.frames.length){
    const past:RainFrame[]=bmkg.frames.map(item=>({
      id:item.id,
      time:item.time,
      kind:'past',
      source:'bmkg-himawari',
      tileUrl:`/api/weather/radar/frame/${item.id}/{z}/{x}/{y}?style=${RAIN_TILE_STYLE}`,
    }));
    const latestPastMs=Date.parse(past.at(-1)!.time);
    // Keep LibreWXR nowcast frames strictly after the latest BMKG observation as optional short forecast
    const forecast=(libre?.forecast||[]).filter(item=>Date.parse(item.time)>latestPastMs);
    const frames=[...past,...forecast].sort((a,b)=>a.time.localeCompare(b.time));
    const age=now-bmkg.latestStamp!;
    const stale=age>25*60;
    return {
      meta:{
        source:'BMKG',
        sourceUrl:BMKG_RAIN_IMAGE_URL,
        retrievedAt:new Date().toISOString(),
        sourceUpdatedAt:new Date(bmkg.latestStamp!*1000).toISOString(),
        status:stale?'stale':'available',
        ...(stale?{message:'Citra potensi hujan BMKG Himawari-9 terlambat diperbarui. Perhatikan jam frame.'}:{}),
      },
      enabled:true,
      interpretationEnabled:false,
      frames,
      attribution:forecast.length?COMBINED_RAIN_ATTRIBUTION:BMKG_RAIN_ATTRIBUTION,
      maxNativeZoom:RAIN_MAX_NATIVE_ZOOM,
      cameraIndicators:[],
    };
  }

  // Fallback to LibreWXR if both RainViewer and BMKG Inderaja are temporarily unavailable
  if(libre&&libre.past.length){
    const frames=[...libre.past,...libre.forecast].sort((a,b)=>a.time.localeCompare(b.time));
    const age=Math.max(now-libre.generated,now-Date.parse(libre.past.at(-1)!.time)/1000);
    return {
      meta:{
        source:'LibreWXR',
        sourceUrl:'https://librewxr.net/',
        retrievedAt:new Date().toISOString(),
        sourceUpdatedAt:new Date(libre.generated*1000).toISOString(),
        status:age>30*60?'unavailable':age>15*60?'stale':'available',
        ...(age>15*60?{message:'Frame estimasi hujan terlambat diperbarui. Perhatikan jam frame.'}:{}),
      },
      enabled:age<=30*60,
      interpretationEnabled:false,
      frames,
      attribution:LIBRE_ATTRIBUTION,
      maxNativeZoom:RAIN_MAX_NATIVE_ZOOM,
      cameraIndicators:[],
    };
  }

  throw new Error('No precipitation history available');
}

export async function rainTile(frame:string,z:number,x:number,y:number){
  if(frame.startsWith('rv-')){
    return renderRainViewerTile(frame,z,x,y);
  }
  if(frame.startsWith('bmkg-')){
    return renderBmkgRainTile(frame,z,x,y);
  }
  const catalog=await getRainFrames();
  if(!catalog.frames.some(item=>item.id===frame))return null;
  const body=await providerBytes(`${LIBRE}/v2/radar/${frame}/512/${z}/${x}/${y}/${RAIN_COLOR_SCHEME}/1_0.png`,600,1500000,'image/png',15000);
  if(body.length<8||body.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw new Error('Invalid rain tile');
  return body;
}
