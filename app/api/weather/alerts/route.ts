import {getAlerts,unavailableAlerts} from '@/lib/weather/server';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(){
  try{const data=await getAlerts();return Response.json(data,{headers:{'Cache-Control':data.meta.status==='available'?'public, max-age=15, s-maxage=30':'no-store'}});}
  catch{return Response.json(unavailableAlerts(),{status:503,headers:{'Cache-Control':'no-store'}});}
}
