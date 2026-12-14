import records from '@/data/cameras.json';
import locations from '@/data/kominfo-v2.json';
export type Position = {lat:number;lng:number};
export type Camera = {
  id:number;sourceId:number;monitorId:number;name:string;aliases:string[];category:string;resolution:number[]|null;
  auditStatus:string;auditDate:string;position:Position|null;
  positionStatus:'source'|'verified'|'conflict'|'missing';positionCandidates:Position[];
  snapshot:{url:string;capturedAt:string;width:number;height:number}|null;
};
// Location IDs are used for links, favorites and map markers. Media and
// monitoring belong to the upstream monitor, shared by some locations.
const archive = new Map(records.map(item => [item.id,item]));
export const cameras = locations.map<Camera>(({id,sourceId,monitorId,name,category,lat,lng}) => {
  const historical = archive.get(monitorId);
  const previous = archive.get(id);
  const position = {lat,lng};
  const label = name.replace('Playgorund','Playground');
  const aliases = new Set([name, previous?.name, ...(previous?.aliases ?? [])].filter((v): v is string => Boolean(v)));
  aliases.delete(label);
  for (const other of locations) if (other.id !== id) aliases.delete(other.name);
  return {
    id,sourceId,monitorId,name:label,aliases:[...aliases],category,position,
    positionStatus:'source',positionCandidates:[position],
    resolution:historical?.resolution ?? null, auditStatus:historical?.auditStatus ?? 'unverified',
    auditDate:historical?.auditDate ?? '',snapshot:historical?.snapshot ?? null,
  };
}).sort((a,b)=>Number(Boolean(b.snapshot))-Number(Boolean(a.snapshot))||a.name.localeCompare(b.name,'id'));
export const cameraIds = new Set(cameras.map(c=>c.id));
export const monitorIds = [...new Set(cameras.map(c=>c.monitorId))];
export const categories = ['Semua',...new Set(cameras.map(c=>c.category))];
export const cameraById = new Map(cameras.map(c=>[c.id,c]));
