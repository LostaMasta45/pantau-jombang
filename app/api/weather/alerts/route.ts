import {getAlerts,unavailableAlerts} from '@/lib/weather/server';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(){
  try{return Response.json(await getAlerts(),{headers:{'Cache-Control':'public, max-age=30, s-maxage=60'}});}
  catch{return Response.json(unavailableAlerts(),{status:503,headers:{'Cache-Control':'no-store'}});}
}
