import records from '@/data/cameras.json';
export type Position = {lat:number;lng:number};
export type Camera = {
  id:number;name:string;aliases:string[];category:string;resolution:number[]|null;
  auditStatus:string;auditDate:string;position:Position|null;
  positionStatus:'source'|'verified'|'conflict'|'missing';positionCandidates:Position[];
  snapshot:{url:string;capturedAt:string;width:number;height:number}|null;
};
export const cameras = (records as Camera[]).sort((a,b)=>Number(Boolean(b.snapshot))-Number(Boolean(a.snapshot))||a.name.localeCompare(b.name,'id'));
export const cameraIds = new Set(cameras.map(c=>c.id));
export const categories = ['Semua','Perbatasan','Persimpangan','Jalan Perkotaan','Area Publik'] as const;
export const cameraById = new Map(cameras.map(c=>[c.id,c]));
