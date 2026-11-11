'use client';

import Link from 'next/link';
import {useCallback, useEffect, useState} from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import {HomeCameraPreview} from '@/components/home-camera-preview';
import type {Camera} from '@/lib/catalog';

/** Rotate a failed source out of the showcase instead of keeping a dead card. */
export function HomeCameraPicks({candidates}: {candidates: Camera[]}) {
  const [unavailable, setUnavailable] = useState<number[]>([]);
  const reject = useCallback((id: number) => setUnavailable(previous => previous.includes(id) ? previous : [...previous, id]), []);
  const picks = candidates.filter(camera => !unavailable.includes(camera.id)).slice(0, 3);
  useEffect(() => {
    if (picks.length === 3) return;
    const timer = setInterval(() => { if (!document.hidden) setUnavailable([]); }, 60000);
    return () => clearInterval(timer);
  }, [picks.length]);

  return <>
    <div className="home-camera-grid">{picks.map((camera, index) => <Link href={`/pantau?camera=${camera.id}`} prefetch={false} className="home-camera-card" key={camera.id}>
      <div className="home-camera-photo"><HomeCameraPreview cameraId={camera.id} name={camera.name} snapshot={camera.snapshot} onUnavailable={reject}/><span className="home-card-open"><ArrowUpRight size={22} aria-hidden="true"/></span></div>
      <div className="home-camera-caption"><span>0{index + 1} / {camera.category}</span><h3>{camera.name}</h3><span className="home-camera-action">Buka kamera<ArrowRight size={16} aria-hidden="true"/></span></div>
    </Link>)}</div>
    {picks.length < 3 && <p className="home-live-note" role="status">Sebagian sumber kamera sedang tidak tersedia. Kamera contoh diperiksa kembali secara otomatis.</p>}
  </>;
}
