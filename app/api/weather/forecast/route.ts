import {getForecast,unavailableForecast} from '@/lib/weather/server';
import {villageByCode} from '@/lib/weather/regions';
import {inJombang} from '@/lib/weather/regions';
import {getPointForecast,unavailablePointForecast} from '@/lib/weather/providers';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  if(params.has('lat')||params.has('lng')){
    const lat=params.get('lat'),lng=params.get('lng'),point={lat:Number(lat),lng:Number(lng)};
    if(!lat?.trim()||!lng?.trim()||!inJombang(point))return Response.json(unavailablePointForecast(),{status:400,headers:{'Cache-Control':'no-store'}});
    try{return Response.json(await getPointForecast(point),{headers:{'Cache-Control':'public, max-age=60, s-maxage=900'}});}
    catch{return Response.json(unavailablePointForecast(),{status:503,headers:{'Cache-Control':'no-store'}});}
  }
  const code=params.get('adm4')||'';
  if(!villageByCode.has(code))return Response.json(unavailableForecast('Pilih kode desa yang tercatat di Kabupaten Jombang.'),{status:400,headers:{'Cache-Control':'no-store'}});
  try{return Response.json(await getForecast(code),{headers:{'Cache-Control':'public, max-age=60, s-maxage=1800'}});}
  catch{return Response.json(unavailableForecast(),{status:503,headers:{'Cache-Control':'no-store'}});}
}
