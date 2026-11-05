import {getRainFrames,unavailableRain} from '@/lib/weather/providers';
export const runtime='nodejs';
export const maxDuration=20;
export async function GET(){
  try{return Response.json(await getRainFrames(),{headers:{'Cache-Control':'public, max-age=30, s-maxage=60'}});}
  catch{return Response.json(unavailableRain(),{status:503,headers:{'Cache-Control':'no-store'}});}
}
