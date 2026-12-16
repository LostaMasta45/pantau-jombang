'use client';

import Link from 'next/link';
import {useCallback, useMemo, useState} from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';
import {HomeCameraPreview} from '@/components/home-camera-preview';
import {selectShowcaseCameras} from '@/lib/home-picks';
import type {Camera} from '@/lib/catalog';

/**
 * Rotate individually failed cameras out when healthy backups exist,
 * while ALWAYS preserving 3 visible showcase cards with archive posters
 * during broad upstream outages so the 3-column grid never disappears.
 */
export function HomeCameraPicks({candidates}: {candidates: Camera[]}) {
  const [unavailable, setUnavailable] = useState<number[]>([]);

  const {picks, degraded, allUnavailable} = useMemo(
    () => selectShowcaseCameras(candidates, unavailable, 3),
    [candidates, unavailable],
  );

  const reject = useCallback((id: number) => {
    setUnavailable(previous => (previous.includes(id) ? previous : [...previous, id]));
  }, []);

  const recover = useCallback((id: number) => {
    setUnavailable(previous => (previous.includes(id) ? previous.filter(item => item !== id) : previous));
  }, []);

  return (
    <>
      <div className="home-camera-grid">
        {picks.map((camera, index) => (
          <Link href={`/pantau?camera=${camera.id}`} className="home-camera-card" key={camera.id}>
            <div className="home-camera-photo">
              <HomeCameraPreview
                cameraId={camera.id}
                name={camera.name}
                snapshot={camera.snapshot}
                onUnavailable={degraded ? undefined : reject}
                onRecovered={recover}
              />
              <span className="home-card-open">
                <ArrowUpRight size={22} aria-hidden="true" />
              </span>
            </div>
            <div className="home-camera-caption">
              <span>0{index + 1} / {camera.category}</span>
              <h3>{camera.name}</h3>
              <span className="home-camera-action">
                Buka kamera
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {degraded && (
        <p className="home-live-note" role="status">
          {allUnavailable
            ? 'Sumber CCTV publik Diskominfo sedang tidak dapat diakses sementara. Menampilkan foto arsip lokasi — tayangan live akan pulih otomatis saat sumber kembali aktif.'
            : 'Sebagian sumber kamera sedang tidak tersedia. Kamera cadangan tetap ditampilkan dengan foto arsip dan diperiksa ulang otomatis.'}
        </p>
      )}
    </>
  );
}
