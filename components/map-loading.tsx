'use client';

import {memo, useLayoutEffect, useRef} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {useLoadingReducedMotion} from '@/components/camera-loading-art';
import {MapRouteLoadingArt} from '@/components/map-loading-concepts';
import {ViewportLoading} from '@/components/viewport-loading';
import {useIntroGate} from '@/components/intro-clock';
import {useIntroProgress} from '@/components/use-intro-progress';
import './map-loading.css';

export function useMapEntry(active: boolean, ready: boolean) {
  const entry = useIntroGate('map', active, 180, ready);
  return {loading: entry.visible, leaving: entry.leaving, dismiss: entry.dismiss};
}

export const MapLoading=memo(function MapLoading({progress, leaving, onSkip}: {progress?: number; leaving?: boolean; onSkip?: () => void}) {
  const entry = useIntroProgress(true, 180, 'map');
  leaving = leaving ?? entry.leaving;
  onSkip = onSkip ?? entry.dismiss;
  const reduced = useLoadingReducedMotion();
  const host = useRef<HTMLDivElement>(null);
  const value = Math.max(1, Math.min(100, Math.round(progress ?? entry.progress)));
  useLayoutEffect(() => () => {
    if (!host.current?.contains(document.activeElement)) return;
    const dock = document.querySelector<HTMLElement>('.floating-dock-map');
    const trigger = dock?.getBoundingClientRect().width ? dock : document.querySelector<HTMLElement>('.view-switch button');
    requestAnimationFrame(()=>trigger?.isConnected&&trigger.focus({preventScroll: true}));
  }, []);
  if (!entry.visible && progress === undefined) return null;
  return <ViewportLoading><div ref={host} className="map-watch-loading" data-leaving={leaving || undefined}>
    <div className="map-entry-card map-idea-screen" data-motion="full" data-reduced={reduced || undefined}>
      <span className="map-entry-kicker">JOMBANG / MULAI MENJELAJAH</span>
      <div className="map-entry-art" aria-hidden="true"><MapRouteLoadingArt /></div>
      <div className="map-entry-copy" role="status" aria-live="polite"><h2>Setiap jalan, punya tujuan.</h2><p>Menyiapkan peta dan sudut kotamu.</p></div>
      <div className="map-entry-progress" role="progressbar" aria-label="Animasi pembuka peta" aria-valuemin={1} aria-valuemax={100} aria-valuenow={value}>
        <div className="map-entry-progress-top"><span>Membuka peta Jombang</span><strong>{value}%</strong></div>
        <div className="home-loader-track map-entry-track"><div className="home-loader-progress-fill" style={{transform: `scaleX(${value / 100})`}} /></div>
      </div>
      {onSkip && <button type="button" className="map-entry-skip" onClick={onSkip}>Buka peta sekarang<ArrowUpRight size={14} aria-hidden="true" /></button>}
    </div>
  </div></ViewportLoading>;
});
