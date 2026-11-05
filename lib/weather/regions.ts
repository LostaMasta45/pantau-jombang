import catalog from '@/data/weather/jombang.json';
import type {Camera,Position} from '@/lib/catalog';

export const districts=catalog.districts;
export const villages=catalog.villages;
export const villageByCode=new Map(villages.map(village=>[village.code,village]));
export const districtByCode=new Map(districts.map(district=>[district.code,district]));
export const jombangBoundary:Position[]=catalog.boundary.map(point=>({lat:point[0],lng:point[1]}));
export const JOMBANG_CENTER:Position={lat:-7.5461,lng:112.2331};
export const DEFAULT_DISTRICT='35.17.09';

export function validPosition(point:Position){return Number.isFinite(point.lat)&&Number.isFinite(point.lng)&&Math.abs(point.lat)<=90&&Math.abs(point.lng)<=180;}
function cross(a:Position,b:Position,c:Position){return (b.lng-a.lng)*(c.lat-a.lat)-(b.lat-a.lat)*(c.lng-a.lng);}
function onSegment(point:Position,a:Position,b:Position){
  return Math.abs(cross(a,b,point))<1e-10&&point.lng>=Math.min(a.lng,b.lng)-1e-10&&point.lng<=Math.max(a.lng,b.lng)+1e-10&&point.lat>=Math.min(a.lat,b.lat)-1e-10&&point.lat<=Math.max(a.lat,b.lat)+1e-10;
}
export function pointInRing(point:Position,ring:Position[]){
  if(!validPosition(point)||ring.length<3)return false;
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if(onSegment(point,a,b))return true;
    if((a.lat>point.lat)!==(b.lat>point.lat)&&point.lng<(b.lng-a.lng)*(point.lat-a.lat)/(b.lat-a.lat)+a.lng)inside=!inside;
  }
  return inside;
}
export function inJombang(point:Position){return pointInRing(point,jombangBoundary);}
function bounds(ring:Position[]){return ring.reduce((box,p)=>({south:Math.min(box.south,p.lat),north:Math.max(box.north,p.lat),west:Math.min(box.west,p.lng),east:Math.max(box.east,p.lng)}),{south:Infinity,north:-Infinity,west:Infinity,east:-Infinity});}
export function ringsIntersect(a:Position[],b:Position[]){
  if(a.length<3||b.length<3)return false;
  const x=bounds(a),y=bounds(b);
  if(x.north<y.south||y.north<x.south||x.east<y.west||y.east<x.west)return false;
  if(a.some(p=>pointInRing(p,b))||b.some(p=>pointInRing(p,a)))return true;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
    const p=a[i],q=a[(i+1)%a.length],r=b[j],s=b[(j+1)%b.length];
    const c1=cross(p,q,r),c2=cross(p,q,s),c3=cross(r,s,p),c4=cross(r,s,q);
    if((c1*c2<0&&c3*c4<0)||onSegment(r,p,q)||onSegment(s,p,q)||onSegment(p,r,s)||onSegment(q,r,s))return true;
  }
  return false;
}
export function distanceKm(a:Position,b:Position){
  const rad=Math.PI/180,dLat=(b.lat-a.lat)*rad,dLng=(b.lng-a.lng)*rad;
  const h=Math.sin(dLat/2)**2+Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(dLng/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(Math.min(1,h)),Math.sqrt(Math.max(0,1-h)));
}
export function nearestCameras(cameras:Camera[],point:Position){
  return cameras.filter(camera=>camera.position&&(camera.positionStatus==='source'||camera.positionStatus==='verified')&&inJombang(camera.position))
    .map(camera=>({camera,distance:distanceKm(point,camera.position!)})).filter(item=>item.distance<=5)
    .sort((a,b)=>a.distance-b.distance||a.camera.id-b.camera.id).slice(0,3);
}
