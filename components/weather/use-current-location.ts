'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type {Position} from '@/lib/catalog';

export type LocationFix=Position&{accuracy:number;timestamp:number};
export const PRECISE_LOCATION_METERS=100;
const MAX_FIX_AGE=30000;

export function useCurrentLocation(visible:boolean){
  const [enabled,setEnabled]=useState(false),[fix,setFix]=useState<LocationFix|null>(null);
  const [error,setError]=useState(''),[clock,setClock]=useState(0),[attempt,setAttempt]=useState(0);
  const running=useRef(false);
  const stop=useCallback(()=>{running.current=false;setEnabled(false);setFix(null);setError('');},[]);
  const toggle=useCallback(()=>{if(running.current){stop();return;}running.current=true;setFix(null);setError('');setClock(Date.now());setEnabled(true);},[stop]);
  const retry=useCallback(()=>{setError('');setAttempt(value=>value+1);},[]);
  useEffect(()=>{
    if(!enabled||!visible)return;
    if(!window.isSecureContext||!navigator.geolocation){setError('Lokasi memerlukan HTTPS dan browser yang mendukung GPS.');running.current=false;setEnabled(false);return;}
    let alive=true;
    const tick=()=>setClock(Date.now());tick();
    const timer=setInterval(tick,5000);
    let id:number|undefined;
    const fail=(failure:GeolocationPositionError)=>{
      if(!alive||!running.current)return;
      tick();
      setError(failure.code===1?'Izin lokasi ditolak. Izinkan lokasi lewat pengaturan situs pada browser.':failure.code===3?'GPS belum mendapat posisi baru. Coba di tempat terbuka, lalu coba lagi.':'Posisi belum tersedia. Aktifkan layanan lokasi perangkat, lalu coba lagi.');
      if(failure.code===1){running.current=false;setEnabled(false);setFix(null);}
    };
    try{
      id=navigator.geolocation.watchPosition(position=>{
        if(!alive||!running.current)return;
        const {latitude:lat,longitude:lng,accuracy}=position.coords,now=Date.now();
        if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180||!Number.isFinite(accuracy)||accuracy<=0||!Number.isFinite(position.timestamp)||now-position.timestamp>MAX_FIX_AGE||position.timestamp-now>5000){setError('Posisi GPS belum cukup baru atau belum valid. Menunggu pembaruan perangkat.');tick();return;}
        setFix(previous=>previous&&previous.timestamp>position.timestamp?previous:{lat,lng,accuracy,timestamp:position.timestamp});setError('');tick();
      },fail,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
    }catch{setError('GPS tidak dapat diaktifkan. Periksa izin lokasi pada browser.');running.current=false;setEnabled(false);}
    return()=>{alive=false;clearInterval(timer);if(id!==undefined)navigator.geolocation.clearWatch(id);};
  },[enabled,visible,attempt]);
  const fresh=!!fix&&visible&&clock-fix.timestamp<=MAX_FIX_AGE;
  const precise=fresh&&fix.accuracy<=PRECISE_LOCATION_METERS;
  return {enabled,fix,error,fresh,precise,toggle,stop,retry};
}
