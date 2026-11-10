'use client';

import {useCallback,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {LazyMotion,MotionConfig} from 'motion/react';
import {ArrowUpRight} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {ViewportLoading} from '@/components/viewport-loading';
import {WeatherLoadingTitle,WeatherSkyArt} from './weather-loading-art';
import './weather-entry.css';

const features=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const reducedQuery='(prefers-reduced-motion: reduce)';
const readReduced=()=>window.matchMedia(reducedQuery).matches;
const serverReduced=()=>true;
function subscribeReduced(notify:()=>void){const query=window.matchMedia(reducedQuery);query.addEventListener('change',notify);return()=>query.removeEventListener('change',notify);}

type EntryState={hydrated:boolean;mapProgress:number;forecastSettled:boolean;alertsSettled:boolean;rainSettled:boolean};
export function useWeatherEntry({hydrated,mapProgress,forecastSettled,alertsSettled,rainSettled}:EntryState){
  const [phase,setPhase]=useState<'loading'|'leaving'|'idle'>('loading');
  const [timedOut,setTimedOut]=useState(false),[progress,setProgress]=useState(1);
  const target=timedOut?100:Math.min(100,1+(hydrated?9:0)+Math.floor(mapProgress*.41)+(forecastSettled?25:0)+(alertsSettled?15:0)+(rainSettled?9:0));
  useEffect(()=>{setProgress(previous=>Math.max(previous,target));},[target]);
  useEffect(()=>{
    if(phase!=='loading')return;
    const timer=setTimeout(()=>setTimedOut(true),10000);
    return()=>clearTimeout(timer);
  },[phase]);
  useEffect(()=>{
    if(phase==='idle')return;
    if(phase==='loading'&&progress!==100)return;
    const timer=setTimeout(()=>setPhase(phase==='loading'?'leaving':'idle'),phase==='loading'?300:160);
    return()=>clearTimeout(timer);
  },[phase,progress]);
  const dismiss=useCallback(()=>setPhase('idle'),[]);
  const status=timedOut?'Membuka cuaca; sebagian data masih menyusul.':!hydrated?'Menyiapkan cuaca Jombang':mapProgress<100?'Membuka peta dan sudut kotamu':!forecastSettled?'Mengambil prakiraan sekitar lokasi':!alertsSettled?'Memeriksa peringatan BMKG':!rainSettled?'Menyiapkan lapisan estimasi hujan':'Halaman cuaca siap dibuka';
  return {visible:phase!=='idle',leaving:phase==='leaving',progress,status,dismiss};
}

export function WeatherEntryLoading({progress=1,status='Menyiapkan cuaca Jombang',leaving=false,onSkip}:{progress?:number;status?:string;leaving?:boolean;onSkip?:()=>void}){
  const reduced=useSyncExternalStore(subscribeReduced,readReduced,serverReduced);
  const host=useRef<HTMLDivElement>(null);
  const value=Math.max(1,Math.min(100,Math.round(progress)));
  useLayoutEffect(()=>{
    const element=host.current;
    return()=>{if(element?.contains(document.activeElement))requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.wx-location-search')?.focus({preventScroll:true}));};
  },[]);
  return <ViewportLoading><LazyMotion features={features} strict><MotionConfig reducedMotion={reduced?'always':'never'}><div ref={host} className="weather-entry-overlay" data-leaving={leaving||undefined} aria-label="Cuaca Jombang sedang disiapkan">
    <div className="weather-entry-grid" aria-hidden="true"/>
    <div className="weather-entry-brand"><BrandLogo size="compact" noTagline/><span>LANGIT &amp; SUDUT KOTA</span></div>
    <div className="weather-entry-card">
      <span className="weather-entry-eyebrow">JOMBANG / CUACA DI SEKITARMU</span>
      <div className="weather-entry-art" aria-hidden="true"><WeatherSkyArt still={reduced||leaving}/></div>
      <h1><WeatherLoadingTitle/></h1>
      <p>Langit boleh berubah. Kita tetap terhubung.</p>
      <div className="weather-entry-progress" role="progressbar" aria-label="Kesiapan halaman cuaca" aria-valuemin={1} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value} dari 100`}>
        <div className="weather-entry-progress-top"><span>{status}</span><strong>{value}<small>%</small></strong></div>
        <div className="weather-entry-track"><i style={{transform:`scaleX(${value/100})`}}/></div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{status}</span>
      {onSkip&&<button className="weather-entry-skip" type="button" onClick={onSkip}>Buka cuaca sekarang<ArrowUpRight size={14} aria-hidden="true"/></button>}
    </div>
    <span className="weather-entry-footer">DARI JOMBANG, UNTUK JOMBANG.</span>
  </div></MotionConfig></LazyMotion></ViewportLoading>;
}
