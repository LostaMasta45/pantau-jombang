'use client';
import {useCallback,useEffect,useState} from 'react';

type Entry={value:unknown;expires:number};
const cache=new Map<string,Entry>();
type Pending={promise:Promise<unknown>;controller:AbortController;users:number};
const pending=new Map<string,Pending>();
async function load(url:string,ttl:number,signal:AbortSignal){
  signal.throwIfAborted();
  const stored=cache.get(url);if(stored&&stored.expires>Date.now())return stored.value;
  let task=pending.get(url);
  if(!task){
    const controller=new AbortController();
    const promise=(async()=>{
      const response=await fetch(url,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(19000)])});
      const value:unknown=await response.json();
      if(!value||typeof value!=='object'||!('meta' in value))throw new Error('Respons cuaca tidak dapat dibaca.');
      if(response.ok&&(value as {meta:{status:string}}).meta.status!=='unavailable'){cache.delete(url);cache.set(url,{value,expires:Date.now()+ttl});if(cache.size>64)cache.delete(cache.keys().next().value!);}
      return value;
    })().finally(()=>{if(pending.get(url)?.controller===controller)pending.delete(url);});
    task={promise,controller,users:0}; pending.set(url,task);
  }
  const entry=task;entry.users++;
  return new Promise<unknown>((resolve,reject)=>{
    let released=false;
    const release=()=>{if(released)return;released=true;signal.removeEventListener('abort',abort);entry.users--;if(!entry.users){entry.controller.abort();if(pending.get(url)===entry)pending.delete(url);}};
    const abort=()=>{release();reject(signal.reason);};
    signal.addEventListener('abort',abort,{once:true});
    entry.promise.then(value=>{release();resolve(value);},error=>{release();reject(error);});
  });
}

export function useWeather<T>(url:string|null,ttl=60000,active=true){
  const [state,setState]=useState<{url:string|null;data:T|null;error:string;loading:boolean}>({url:null,data:null,error:'',loading:false});
  const [attempt,setAttempt]=useState(0);
  const retry=useCallback(()=>{if(url)cache.delete(url);setAttempt(value=>value+1);},[url]);
  useEffect(()=>{
    if(!url||!active)return;
    let disposed=false,busy=false,failures=0;let timer:ReturnType<typeof setTimeout>|undefined;let controller:AbortController|undefined;
    async function refresh(){
      if(disposed||document.hidden||busy)return;busy=true;controller=new AbortController();
      if(timer)clearTimeout(timer);
      setState(previous=>({url,data:previous.url===url?previous.data:null,error:'',loading:true}));
      try{const data=await load(url!,ttl,controller.signal) as T;if(!disposed){setState({url,data,error:'',loading:false});failures=(data as {meta?:{status?:string}})?.meta?.status==='unavailable'?failures+1:0;}}
      catch{if(!disposed&&!document.hidden){failures++;setState({url,data:null,error:'Data cuaca belum dapat dimuat.',loading:false});}}
      busy=false;
      if(!disposed&&!document.hidden)timer=setTimeout(()=>{void refresh();},Math.min(1800000,ttl*2**Math.min(failures,3)));
    }
    const visible=()=>{if(document.hidden){if(timer)clearTimeout(timer);controller?.abort();}else void refresh();};
    void refresh();document.addEventListener('visibilitychange',visible);
    return()=>{disposed=true;controller?.abort();if(timer)clearTimeout(timer);document.removeEventListener('visibilitychange',visible);};
  },[url,ttl,active,attempt]);
  const same=state.url===url;
  return {data:same?state.data:null,error:same?state.error:'',loading:!!url&&active&&(!same||state.loading),retry};
}

export function weatherTime(value:string|null,day=false){
  if(!value||!Number.isFinite(Date.parse(value)))return 'Waktu belum tersedia';
  return new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',...(day?{day:'numeric',month:'short'}:{}),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value))+' WIB';
}
