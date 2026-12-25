import {jombangBoundary} from '@/lib/weather/regions';
import {rainTile} from '@/lib/weather/providers';
import {RAIN_MAX_NATIVE_ZOOM} from '@/lib/weather/rain-palette';
export const runtime='nodejs';
export const maxDuration=30;
const transparent=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADUlEQVQImWNgYGBgAAAABQABh6FO1AAAAABJRU5ErkJggg==','base64');
const rawBox=jombangBoundary.reduce((b,p)=>({south:Math.min(b.south,p.lat),north:Math.max(b.north,p.lat),west:Math.min(b.west,p.lng),east:Math.max(b.east,p.lng)}),{south:90,north:-90,west:180,east:-180});
const margin=0.35;
const box={south:rawBox.south-margin,north:rawBox.north+margin,west:rawBox.west-margin,east:rawBox.east+margin};
export async function GET(_request:Request,{params}:{params:Promise<{id:string;z:string;x:string;y:string}>}){
  const p=await params;if(!/^(?:bmkg-|rv-)?\d{10}$/.test(p.id)||![p.z,p.x,p.y].every(value=>/^\d{1,4}$/.test(value)))return new Response(null,{status:404});
  const z=Number(p.z),x=Number(p.x),y=Number(p.y),n=2**z;
  if(z<5||z>RAIN_MAX_NATIVE_ZOOM||x>=n||y>=n)return new Response(null,{status:404});
  const west=x/n*360-180,east=(x+1)/n*360-180;
  const lat=(row:number)=>Math.atan(Math.sinh(Math.PI*(1-2*row/n)))*180/Math.PI;
  if(east<box.west||west>box.east||lat(y)<box.south||lat(y+1)>box.north)return new Response(new Uint8Array(transparent),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=3600'}});
  try{const body=await rainTile(p.id,z,x,y);if(!body)return new Response(null,{status:404});return new Response(new Uint8Array(body),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=300, s-maxage=600'}});}
  catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});}
}
