'use client';

import { useEffect, useRef, useState } from 'react';
import type { LandmarkController } from '@/lib/landmark-scene';

export function HomeLandmarkModel() {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<LandmarkController | undefined>(undefined);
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
        controller.current = scene;
      } catch { if (!disposed) setStatus('failed'); }
    }
    // Start on hydration, including when the mobile layout places the tower
    // below the fold. The renderer itself pauses when it is not visible.
    void start();
    return () => {
      disposed = true;
      scene?.dispose();
      controller.current = undefined;
    };
  }, []);

  return <figure className="landmark-model" data-status={status} aria-busy={status === 'loading'} aria-label="Model 3D Menara Ringin Contong interaktif">
    <div className="landmark-model-stage">
      <div className="landmark-model-canvas" ref={host} />
    </div>
    <figcaption>
      {status === 'ready' && <div className="landmark-model-tools"><div className="landmark-model-guidance"><p className="landmark-mouse-hint">Klik dan geser untuk memutar<span>Tahan Shift saat menggeser untuk memindahkan model.</span></p><p className="landmark-touch-hint">Usap satu jari untuk memutar<span>Gunakan dua jari untuk menggeser model.</span></p></div><button type="button" onClick={() => controller.current?.reset()} aria-label="Kembalikan sudut pandang model ke posisi awal">Atur ulang</button></div>}
      <p id="landmark-model-help" className="sr-only" role="status">{status === 'loading' ? 'Menyiapkan model 3D…' : status === 'failed' ? 'Model 3D belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.' : 'Klik dan geser dengan mouse atau usap satu jari untuk memutar. Tahan Shift sambil menggeser, geser dengan tombol kanan mouse, atau gunakan dua jari untuk memindahkan model. Tombol panah menggeser; Shift dan panah memutar. Tombol Home mengembalikan sudut awal. Putaran otomatis berhenti selama interaksi dan berlanjut perlahan setelah dilepas.'}</p>
    </figcaption>
  </figure>;
}
