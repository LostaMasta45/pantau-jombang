'use client';

import {useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import {LazyMotion,MotionConfig} from 'motion/react';
import {ArrowUpRight} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {ViewportLoading} from '@/components/viewport-loading';
import {useIntroGate} from '@/components/intro-clock';
import {useIntroProgress} from '@/components/use-intro-progress';
import {WeatherLoadingTitle,WeatherSkyArt} from './weather-loading-art';
import './weather-entry.css';

const features=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const reducedQuery='(prefers-reduced-motion: reduce)';
const readReduced=()=>window.matchMedia(reducedQuery).matches;
const serverReduced=()=>true;
function subscribeReduced(notify:()=>void){const query=window.matchMedia(reducedQuery);query.addEventListener('change',notify);return()=>query.removeEventListener('change',notify);}

type EntryState={hydrated:boolean;mapProgress:number;forecastSettled:boolean;alertsSettled:boolean;rainSettled:boolean};
export function useWeatherEntry({hydrated,mapProgress,forecastSettled,alertsSettled,rainSettled}:EntryState){
  const mapLoaded=hydrated&&mapProgress>=100;
  const entry=useIntroGate('weather',true,160,mapLoaded);
  const settled=mapLoaded&&forecastSettled&&alertsSettled&&rainSettled;
  const status=!entry.visible&&!settled?'Membuka cuaca; sebagian data masih menyusul.':!hydrated?'Menyiapkan cuaca Jombang':mapProgress<100?'Membuka peta dan sudut kotamu':!forecastSettled?'Mengambil prakiraan sekitar lokasi':!alertsSettled?'Memeriksa peringatan BMKG':!rainSettled?'Menyiapkan lapisan potensi hujan':'Halaman cuaca siap dibuka';
  return {...entry,status};
}

export function WeatherEntryLoading({progress,status='Menyiapkan cuaca Jombang',leaving,onSkip}:{progress?:number;status?:string;leaving?:boolean;onSkip?:()=>void}){
  const entry=useIntroProgress(true,160,'weather');
  leaving=leaving??entry.leaving; onSkip=onSkip??entry.dismiss;
  const reduced=useSyncExternalStore(subscribeReduced,readReduced,serverReduced);
  const host=useRef<HTMLDivElement>(null);
  const value=Math.max(1,Math.min(100,Math.round(progress??entry.progress)));
  useLayoutEffect(()=>{
    const element=host.current;
    return()=>{if(element?.contains(document.activeElement))requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.wx-location-search')?.focus({preventScroll:true}));};
  },[]);
  if(!entry.visible&&progress===undefined)return null;
  return <ViewportLoading><LazyMotion features={features} strict><MotionConfig reducedMotion={reduced?'always':'never'}><div ref={host} className="weather-entry-overlay" data-leaving={leaving||undefined} aria-label="Cuaca Jombang sedang disiapkan">
    <div className="weather-entry-grid" aria-hidden="true"/>
    <div className="weather-entry-brand"><BrandLogo size="compact" noTagline/><span>LANGIT &amp; SUDUT KOTA</span></div>
    <div className="weather-entry-card">
      <span className="weather-entry-eyebrow">JOMBANG / CUACA DI SEKITARMU</span>
      <div className="weather-entry-art" aria-hidden="true"><WeatherSkyArt still={reduced||leaving}/></div>
      <h1><WeatherLoadingTitle/></h1>
      <p>Langit boleh berubah. Kita tetap terhubung.</p>
      <div className="weather-entry-progress" role="progressbar" aria-label="Animasi pembuka halaman cuaca" aria-valuemin={1} aria-valuemax={100} aria-valuenow={value} aria-valuetext={`${value} dari 100`}>
        <div className="weather-entry-progress-top"><span>{status}</span><strong>{value}<small>%</small></strong></div>
        <div className="weather-entry-track"><i style={{transform:`scaleX(${value/100})`}}/></div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{status}</span>
      {onSkip&&<button type="button" className="weather-entry-skip" onClick={onSkip}>Buka cuaca sekarang<ArrowUpRight size={14} aria-hidden="true"/></button>}
    </div>
    <span className="weather-entry-footer">DARI JOMBANG, UNTUK JOMBANG.</span>
  </div></MotionConfig></LazyMotion></ViewportLoading>;
}
