'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {chooseDeviceFix, freshDeviceFix, readDeviceFix, LOCATION_REFRESH_MS, PRECISE_LOCATION_METERS, type LocationFix} from '@/lib/weather/device-location';
export {PRECISE_LOCATION_METERS, type LocationFix} from '@/lib/weather/device-location';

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
    let lastReceivedAt=Date.now(),requesting=false;
    let id:number|undefined;
    const fail=(failure:GeolocationPositionError)=>{
      if(!alive||!running.current)return;
      tick();
      setError(failure.code===1?'Izin lokasi ditolak. Izinkan lokasi lewat pengaturan situs pada browser.':failure.code===3?'Perangkat belum memberi posisi baru. Aktifkan lokasi presisi pada HP atau layanan lokasi pada PC, lalu perbarui lokasi.':'Posisi belum tersedia. Aktifkan layanan lokasi perangkat dan Wi-Fi, lalu perbarui lokasi.');
      if(failure.code===1){running.current=false;setEnabled(false);setFix(null);}
    };
    const receive=(position:GeolocationPosition)=>{
        if(!alive||!running.current)return;
        const now=Date.now(),incoming=readDeviceFix(position,now);
        if(!incoming){setError('Posisi perangkat belum cukup baru atau belum valid. Menunggu pembaruan.');tick();return;}
        lastReceivedAt=now;
        setFix(previous=>chooseDeviceFix(previous,incoming,now));setError('');tick();
    };
    // A stationary watch need not emit periodically. Ask for a fresh fix without
    // discarding the last useful position while the browser works on the request.
    const refresh=()=>{
      tick();
      if(!alive||!running.current||requesting||Date.now()-lastReceivedAt<LOCATION_REFRESH_MS)return;
      requesting=true;lastReceivedAt=Date.now();
      try{navigator.geolocation.getCurrentPosition(position=>{requesting=false;receive(position);},failure=>{requesting=false;fail(failure);},{enableHighAccuracy:true,maximumAge:0,timeout:30000});}
      catch{requesting=false;setError('Lokasi belum dapat diperbarui. Periksa layanan lokasi perangkat.');}
    };
    const timer=setInterval(refresh,5000);
    try{
      id=navigator.geolocation.watchPosition(receive,fail,{enableHighAccuracy:true,maximumAge:0,timeout:45000});
    }catch{setError('GPS tidak dapat diaktifkan. Periksa izin lokasi pada browser.');running.current=false;setEnabled(false);}
    return()=>{alive=false;clearInterval(timer);if(id!==undefined)navigator.geolocation.clearWatch(id);};
  },[enabled,visible,attempt]);
  const fresh=visible&&freshDeviceFix(fix,clock);
  const precise=fresh&&!!fix&&fix.accuracy<=PRECISE_LOCATION_METERS;
  return {enabled,fix,error,fresh,precise,toggle,stop,retry};
}
