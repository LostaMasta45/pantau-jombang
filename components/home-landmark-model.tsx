'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Hand, Move, ZoomIn } from 'lucide-react';

export function HomeLandmarkModel() {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let disposed = false;
    let disposeScene = () => {};
    import('@/lib/landmark-scene').then(({ createLandmarkScene }) => {
      if (disposed || !host.current) return;
      const scene = createLandmarkScene(host.current, {
        onReady: () => { if (!disposed) setStatus('ready'); },
        onError: () => { if (!disposed) setStatus('failed'); },
      });
      disposeScene = scene.dispose;
    }).catch(() => { if (!disposed) setStatus('failed'); });
    return () => {
      disposed = true;
      disposeScene();
    };
  }, []);

  return <figure className="landmark-model" data-status={status} aria-label="Model 3D Menara Ringin Contong interaktif">
    <div className="landmark-model-stage">
      <div className="landmark-model-poster" aria-hidden={status === 'ready'}>
        <Image src="/artwork/ringin-contong.png" alt="Menara Ringin Contong, Jombang" width={1086} height={1448} sizes="(max-width: 760px) 68vw, 430px" quality={75} preload />
      </div>
      <div className="landmark-model-canvas" ref={host} />
    </div>
    <figcaption>
      <p id="landmark-model-help" className="sr-only" role="status">{status === 'loading' ? 'Menyiapkan model 3D…' : status === 'failed' ? 'Model 3D belum dapat dimuat. Ilustrasi menara ditampilkan.' : 'Tarik mouse atau satu jari untuk memutar. Klik kanan dan tarik, atau geser dua jari untuk memindahkan posisi. Gunakan roda mouse atau cubit dua jari untuk zoom. Tombol panah untuk menggeser, Shift bersama panah untuk memutar. Model berputar otomatis setelah selesai digeser.'}</p>
      {status === 'ready' ? <div className="landmark-model-hints" aria-label="Petunjuk sentuhan">
        <span><Hand size={15} aria-hidden="true"/><span>1 jari<strong>Putar</strong></span></span>
        <span><Move size={15} aria-hidden="true"/><span>2 jari<strong>Geser</strong></span></span>
        <span><ZoomIn size={15} aria-hidden="true"/><span>Cubit<strong>Zoom</strong></span></span>
      </div> : null}
    </figcaption>
  </figure>;
}
