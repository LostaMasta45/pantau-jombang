'use client';

import {Check, Radio} from 'lucide-react';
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

  if (!active) return null;

  return <div className="camera-loading-motion" data-compact={compact || undefined} data-reduced={reduced || undefined} role="status" aria-live="polite" aria-atomic="true">
    <div className="camera-loading-art-viewport"><CameraLoadingArt reduced={reduced} /></div>
    <div className="camera-loading-copy">
      <strong>{context === 'map' ? 'Menyiapkan peta Jombang.' : sourceReady ? 'Menunggu gambar pertama.' : 'Membuka sudut kotamu.'}</strong>
      <span>{context === 'map' ? 'Kamera tetap bisa dipilih dari daftar lokasi' : sourceReady ? (relay ? 'Menyiapkan tayangan yang kompatibel' : 'Sebentar, gambar kota sedang tiba') : 'Menghubungkan ke kamera pilihanmu'}</span>
    </div>
    <div className="camera-loading-track" aria-hidden="true"><span /></div>
    {!compact && context === 'camera' && <div className="camera-loading-steps" aria-hidden="true"><span data-ready={sourceReady}>{sourceReady ? <Check size={10} /> : <Radio size={10} />}Sumber</span><i /><span>Tayangan</span></div>}
    <span className="sr-only">{context === 'map' ? 'Peta' : 'Kamera'} {name}.</span>
  </div>;
}
