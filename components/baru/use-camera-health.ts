'use client';
import {startTransition,useCallback,useEffect,useRef,useState} from 'react';
import type {Camera} from '@/lib/catalog';
import {CAMERA_HEALTH_TTL,type CameraHealth,type CameraHealthMap} from '@/lib/camera-health';

export function useCameraHealth(cameras:Camera[],active:boolean){
  const [health,setHealth]=useState<CameraHealthMap>({});
  const latest=useRef<CameraHealthMap>({});
  const merge=useCallback((updates:CameraHealthMap)=>{
    const next={...latest.current};
    for(const [id,result] of Object.entries(updates)){
      if(!next[Number(id)]||result.checkedAt>=next[Number(id)].checkedAt)next[Number(id)]=result;
    }
    latest.current=next;startTransition(()=>setHealth(next));
  },[]);
  const report=useCallback((id:number,status:CameraHealth['status'])=>merge({[id]:{status,checkedAt:Date.now()}}),[merge]);
  useEffect(()=>{
    if(!active)return;
    const abort=new AbortController();
    let checking=false;
    async function check(){
      if(checking||document.hidden)return;
      checking=true;
      const pending=cameras.filter(camera=>!latest.current[camera.id]||Date.now()-latest.current[camera.id].checkedAt>=CAMERA_HEALTH_TTL);
      try{for(let index=0;index<pending.length&&!abort.signal.aborted&&!document.hidden;index+=4){
        try{
          const response=await fetch('/api/camera-health',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:pending.slice(index,index+4).map(camera=>camera.id)}),signal:AbortSignal.any([abort.signal,AbortSignal.timeout(55000)])});
          // A shared source/session outage is not evidence that every camera failed.
          if(!response.ok)break;
          const body=await response.json() as {cameras:CameraHealthMap};
          if(!abort.signal.aborted)merge(body.cameras);
        }catch{break;}
      }}finally{checking=false;}
    }
    const onVisible=()=>{if(!document.hidden)void check();};
    void check();document.addEventListener('visibilitychange',onVisible);
    return()=>{abort.abort();document.removeEventListener('visibilitychange',onVisible);};
  },[active,cameras,merge]);
  return {health,report};
}
