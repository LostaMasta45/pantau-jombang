'use client';

import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {useLoadingReducedMotion} from '@/components/camera-loading-art';
import {MapRouteLoadingArt} from '@/components/map-loading-concepts';
import {ViewportLoading} from '@/components/viewport-loading';
import './map-loading.css';

export function useMapEntry(active: boolean, ready: boolean, sequence: number) {
  const [phase, setPhase] = useState<'loading' | 'leaving' | 'idle'>(active ? 'loading' : 'idle');
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const dismissed = useRef(false);
  useLayoutEffect(() => {
    dismissed.current = false;
    setMinimumElapsed(false);
    setTimedOut(false);
    setPhase(active ? 'loading' : 'idle');
    if (!active) return;
    const timer = setTimeout(() => setMinimumElapsed(true), ready ? 0 : 600);
    const deadline = setTimeout(() => setTimedOut(true), 10000);
    return () => { clearTimeout(timer); clearTimeout(deadline); };
  }, [active, sequence]);
  useEffect(() => {
    if (!active || !(ready || timedOut) || !minimumElapsed || dismissed.current) return;
    setPhase('leaving');
    const timer = setTimeout(() => setPhase('idle'), 240);
    return () => clearTimeout(timer);
  }, [active, ready, timedOut, minimumElapsed]);
  const dismiss = useCallback(() => { dismissed.current = true; setPhase('idle'); }, []);
  return {loading: active && phase !== 'idle', leaving: phase === 'leaving', dismiss};
}

export function MapLoading({leaving = false, onSkip}: {leaving?: boolean; onSkip?: () => void}) {
  const reduced = useLoadingReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => () => {
    if (!host.current?.contains(document.activeElement)) return;
    const dock = document.querySelector<HTMLElement>('.floating-dock-map');
    const trigger = dock?.getBoundingClientRect().width ? dock : document.querySelector<HTMLElement>('.view-switch button');
    trigger?.focus({preventScroll: true});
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
}
