'use client';

import { useEffect, useRef, useState } from 'react';
import { Hand, Move, ZoomIn } from 'lucide-react';
import type { LandmarkController } from '@/lib/landmark-scene';

export function HomeLandmarkModel() {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let scene: LandmarkController | undefined;
    async function start() {
      try {
        const {createLandmarkScene} = await import('@/lib/landmark-scene');
        if (disposed) return;
        scene = createLandmarkScene(element!, {
          onReady: () => { if (!disposed) setStatus('ready'); },
          onError: () => { if (!disposed) setStatus('failed'); },
        });
      } catch { if (!disposed) setStatus('failed'); }
    }
    // Start on hydration, including when the mobile layout places the tower
    // below the fold. The renderer itself pauses when it is not visible.
    void start();
    return () => {
      disposed = true;
      scene?.dispose();
    };
  }, []);

  return <figure className="landmark-model" data-status={status} aria-busy={status === 'loading'} aria-label="Model 3D Menara Ringin Contong interaktif">
    <div className="landmark-model-stage">
      <div className="landmark-model-canvas" ref={host} />
    </div>
    <figcaption>
      <p id="landmark-model-help" className="sr-only" role="status">{status === 'loading' ? 'Menyiapkan model 3D…' : status === 'failed' ? 'Model 3D belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.' : 'Tarik mouse atau satu jari untuk memutar. Klik kanan dan tarik, atau geser dua jari untuk memindahkan posisi. Gunakan roda mouse atau cubit dua jari untuk zoom. Tombol panah untuk menggeser, Shift bersama panah untuk memutar. Model berputar otomatis setelah selesai digeser.'}</p>
      {status === 'ready' ? <div className="landmark-model-hints" aria-label="Petunjuk sentuhan">
        <span><Hand size={15} aria-hidden="true"/><span>1 jari<strong>Putar</strong></span></span>
        <span><Move size={15} aria-hidden="true"/><span>2 jari<strong>Geser</strong></span></span>
        <span><ZoomIn size={15} aria-hidden="true"/><span>Cubit<strong>Zoom</strong></span></span>
      </div> : null}
    </figcaption>
  </figure>;
}
