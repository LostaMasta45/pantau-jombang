'use client';

import {useEffect, useRef} from 'react';
import {Check, Radio} from 'lucide-react';
import {animate} from 'motion/react';
import {CameraLoadingArt, useLoadingReducedMotion} from '@/components/camera-loading-art';
import './camera-loader.css';

export function CameraLoader({name, sourceReady = false, relay = false, active = true, compact = false, context = 'camera'}: {
  name: string;
  sourceReady?: boolean;
  relay?: boolean;
  active?: boolean;
  compact?: boolean;
  context?: 'camera' | 'map';
}) {
  const reduced = useLoadingReducedMotion();
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = progress.current;
    if (!active || !element) return;
    const control = animate(element, reduced ? {opacity: [.4, 1, .4]} : {transform: ['translateX(-105%)', 'translateX(340%)']}, {
      duration: reduced ? 4.8 : 3.2, repeat: Infinity, ease: 'linear',
    });
    return () => {
      control.stop();
      element.style.removeProperty('transform');
      element.style.removeProperty('opacity');
    };
  }, [active, reduced]);

  if (!active) return null;

  return <div className="camera-loading-motion" data-compact={compact || undefined} role="status" aria-live="polite" aria-atomic="true">
    <div className="camera-loading-art-viewport"><CameraLoadingArt reduced={reduced} /></div>
    <div className="camera-loading-copy">
      <strong>{context === 'map' ? 'Menyiapkan peta Jombang.' : sourceReady ? 'Menunggu gambar pertama.' : 'Membuka sudut kotamu.'}</strong>
      <span>{context === 'map' ? 'Kamera tetap bisa dipilih dari daftar lokasi' : sourceReady ? (relay ? 'Menyiapkan tayangan yang kompatibel' : 'Sebentar, gambar kota sedang tiba') : 'Menghubungkan ke kamera pilihanmu'}</span>
    </div>
    <div className="camera-loading-track" aria-hidden="true"><span ref={progress} /></div>
    {!compact && context === 'camera' && <div className="camera-loading-steps" aria-hidden="true"><span data-ready={sourceReady}>{sourceReady ? <Check size={10} /> : <Radio size={10} />}Sumber</span><i /><span>Tayangan</span></div>}
    <span className="sr-only">{context === 'map' ? 'Peta' : 'Kamera'} {name}.</span>
  </div>;
}
