'use client';

import {Camera,Check,Radio} from 'lucide-react';
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {animate} from 'motion/react';

const reducedMotionQuery='(prefers-reduced-motion: reduce)';
function subscribeMotionPreference(listener:()=>void) {
  const media=window.matchMedia(reducedMotionQuery);
  media.addEventListener('change',listener);
  return()=>media.removeEventListener('change',listener);
}
const getMotionPreference=()=>window.matchMedia(reducedMotionQuery).matches;
const getServerMotionPreference=()=>true;

export function CameraLoader({name,sourceReady,relay,active=true}: {name: string; sourceReady: boolean; relay: boolean; active?: boolean}) {
  const root=useRef<HTMLDivElement>(null);
  const reduced=useSyncExternalStore(subscribeMotionPreference,getMotionPreference,getServerMotionPreference);

  useEffect(()=>{
    const element=root.current;
    if(!element||!active)return;
    const controls: {stop:()=>void}[]=[];
    const run=(selector:string,keyframes:{transform?:string[];opacity?:number[]},duration:number,delay=0)=>{
      const target=element.querySelector<HTMLElement>(selector);
      if(target)controls.push(animate(target,keyframes,{duration,delay,repeat:Infinity,ease:'linear'}));
    };
    // Motion uses the Web Animations API, independent of the global CSS animation reset.
    // Reduced motion keeps visible light pulses without rotation or spatial movement.
    if(!reduced)run('.signal-radar-sweep',{transform:['rotate(0deg)','rotate(360deg)']},2.4);
    run('.signal-wave-one',reduced?{opacity:[.12,.85,.12]}:{transform:['scale(.8)','scale(1.8)'],opacity:[0,.65,0]},reduced?2:2.4);
    run('.signal-wave-two',reduced?{opacity:[.1,.65,.1]}:{transform:['scale(.8)','scale(1.8)'],opacity:[0,.65,0]},reduced?2:2.4,reduced?-.8:-1.2);
    run('.signal-radar-core',{opacity:[.4,1,.4]},reduced?2:1.8);
    run('.signal-radar-point',{opacity:[.2,1,.2]},1.6);
    for(let i=1;i<=4;i++)run(`.signal-equalizer b:nth-child(${i})`,reduced?{opacity:[.25,1,.25]}:{transform:['scaleY(.3)','scaleY(1)','scaleY(.3)']},1.2,-i*.25);
    return()=>{
      controls.forEach(control=>control.stop());
      element.querySelectorAll<HTMLElement>('.signal-radar-sweep,.signal-radar-wave,.signal-radar-core,.signal-radar-point,.signal-equalizer b').forEach(target=>{target.style.removeProperty('transform');target.style.removeProperty('opacity');});
    };
  },[active,reduced]);

  return <div ref={root} className="signal-loader" data-reduced-motion={reduced||undefined} role="status" aria-live="polite">
    <div className="signal-radar" aria-hidden="true">
      <span className="signal-radar-grid"/>
      <span className="signal-radar-sweep"/>
      <span className="signal-radar-wave signal-wave-one"/>
      <span className="signal-radar-wave signal-wave-two"/>
      <span className="signal-radar-core"><Camera size={23} strokeWidth={1.5}/></span>
      <span className="signal-radar-point"/>
    </div>
    <div className="signal-loader-copy"><strong>{sourceReady?'Menunggu gambar pertama.':'Menemukan sinyal kota.'}</strong><span>{sourceReady?(relay?'Menyiapkan tayangan yang kompatibel':'Menghubungkanmu dengan lokasi pilihan'):'Menyambungkan ke sumber kamera publik'}</span></div>
    <div className="signal-steps" aria-hidden="true"><span data-ready={sourceReady}>{sourceReady?<Check size={11}/>:<Radio size={11}/>}Sumber</span><i/><span data-current={sourceReady}><span className="signal-equalizer"><b/><b/><b/><b/></span>Tayangan</span></div>
    <span className="sr-only">Menghubungkan kamera {name}. Kamu bisa memilih kamera lain sambil menunggu.</span>
  </div>;
}
