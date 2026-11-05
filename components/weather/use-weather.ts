'use client';
import {useCallback,useEffect,useState} from 'react';

type Entry={value:unknown;expires:number};
const cache=new Map<string,Entry>();
const pending=new Map<string,Promise<unknown>>();
async function load(url:string,ttl:number){
  const stored=cache.get(url);if(stored&&stored.expires>Date.now())return stored.value;
  let task=pending.get(url);
  if(!task){
    task=(async()=>{
      const response=await fetch(url,{signal:AbortSignal.timeout(19000)});
      const value:unknown=await response.json();
      if(!value||typeof value!=='object'||!('meta' in value))throw new Error('Respons cuaca tidak dapat dibaca.');
      if(response.ok){cache.delete(url);cache.set(url,{value,expires:Date.now()+ttl});if(cache.size>64)cache.delete(cache.keys().next().value!);}
      return value;
    })().finally(()=>pending.delete(url));
    pending.set(url,task);
  }
  return task;
}

export function useWeather<T>(url:string|null,ttl=60000,active=true){
  const [state,setState]=useState<{url:string|null;data:T|null;error:string;loading:boolean}>({url:null,data:null,error:'',loading:false});
  const [attempt,setAttempt]=useState(0);
  const retry=useCallback(()=>{if(url)cache.delete(url);setAttempt(value=>value+1);},[url]);
  useEffect(()=>{
    if(!url||!active)return;
    let disposed=false;let timer:ReturnType<typeof setTimeout>|undefined;
    async function refresh(){
      if(disposed||document.hidden)return;
      if(timer)clearTimeout(timer);
      setState(previous=>({url,data:previous.url===url?previous.data:null,error:'',loading:true}));
      try{const data=await load(url!,ttl) as T;if(!disposed)setState({url,data,error:'',loading:false});}
      catch{if(!disposed)setState({url,data:null,error:'Data cuaca belum dapat dimuat.',loading:false});}
      if(!disposed)timer=setTimeout(()=>{void refresh();},ttl);
    }
    const visible=()=>{if(document.hidden){if(timer)clearTimeout(timer);}else void refresh();};
    void refresh();document.addEventListener('visibilitychange',visible);
    return()=>{disposed=true;if(timer)clearTimeout(timer);document.removeEventListener('visibilitychange',visible);};
  },[url,ttl,active,attempt]);
  const same=state.url===url;
  return {data:same?state.data:null,error:same?state.error:'',loading:!!url&&active&&(!same||state.loading),retry};
}

export function weatherTime(value:string|null,day=false){
  if(!value||!Number.isFinite(Date.parse(value)))return 'Waktu belum tersedia';
  return new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',...(day?{day:'numeric',month:'short'}:{}),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value))+' WIB';
}
