'use client';

import {memo,useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {useLoadingReducedMotion} from '@/components/camera-loading-art';
import {MapRouteLoadingArt} from '@/components/map-loading-concepts';
import {ViewportLoading} from '@/components/viewport-loading';
import './map-loading.css';

export function useMapEntry(active: boolean, ready: boolean) {
  const [phase, setPhase] = useState<'loading' | 'leaving' | 'idle'>(active&&!ready ? 'loading' : 'idle');
  useLayoutEffect(() => {
    if(!active){setPhase('idle');return;}
    if(ready){setPhase(previous=>previous==='loading'?'leaving':previous);return;}
    setPhase('loading');
    const deadline=setTimeout(()=>setPhase('leaving'),10000);
    return()=>clearTimeout(deadline);
  }, [active, ready]);
  useEffect(() => {
    if(phase!=='leaving')return;
    const timer = setTimeout(() => setPhase('idle'), 180);
    return () => clearTimeout(timer);
  }, [phase]);
  const dismiss = useCallback(() => setPhase('idle'), []);
  return {loading: active && phase !== 'idle', leaving: phase === 'leaving', dismiss};
}

export const MapLoading=memo(function MapLoading({leaving = false, onSkip}: {leaving?: boolean; onSkip?: () => void}) {
  const reduced = useLoadingReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => () => {
    if (!host.current?.contains(document.activeElement)) return;
    const dock = document.querySelector<HTMLElement>('.floating-dock-map');
    const trigger = dock?.getBoundingClientRect().width ? dock : document.querySelector<HTMLElement>('.view-switch button');
    requestAnimationFrame(()=>trigger?.isConnected&&trigger.focus({preventScroll: true}));
  }, []);
  return <ViewportLoading><div ref={host} className="map-watch-loading" data-leaving={leaving || undefined}>
    <div className="map-entry-card map-idea-screen" data-motion="full" data-reduced={reduced || undefined}>
      <span className="map-entry-kicker">JOMBANG / MULAI MENJELAJAH</span>
      <div className="map-entry-art" aria-hidden="true"><MapRouteLoadingArt /></div>
      <div className="map-entry-copy" role="status" aria-live="polite"><h2>Setiap jalan, punya tujuan.</h2><p>Menyiapkan peta dan sudut kotamu.</p></div>
      <div className="home-loader-track map-entry-track" aria-hidden="true"><div className="map-idea-progress" data-map-motion /></div>
      {onSkip && <button type="button" className="map-entry-skip" onClick={onSkip}>Buka peta sekarang<ArrowUpRight size={14} aria-hidden="true" /></button>}
    </div>
  </div></ViewportLoading>;
});
