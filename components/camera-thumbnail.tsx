'use client';

import {useState} from 'react';
import Image from 'next/image';
import {cameraAreaThumbnail, type ThumbnailCamera} from '@/lib/camera-thumbnail';
import './camera-thumbnail.css';

export function CameraThumbnail({camera, row = false, sizes = '(max-width: 599px) calc(100vw - 32px), (max-width: 899px) 50vw, (max-width: 1350px) 33vw, 25vw'}: {camera: ThumbnailCamera; row?: boolean; sizes?: string}) {
  const [failed, setFailed] = useState(0);
  const area = cameraAreaThumbnail(camera);
  const archive = Boolean(camera.snapshot) && failed === 0;
  const src = failed > 1 ? '/artwork/camera-location.svg' : archive ? camera.snapshot!.url : area.src;
  const label = failed > 1 ? 'ILUSTRASI' : archive ? 'ARSIP' : area.label;
  return <>
    <Image src={src} alt={archive ? `Foto arsip kamera ${camera.name}` : failed > 1 ? 'Ilustrasi lokasi kamera' : area.alt}
      width={row ? 56 : camera.snapshot?.width ?? 480} height={row ? 44 : camera.snapshot?.height ?? 360}
      sizes={row ? '56px' : sizes} quality={60}
      loading="lazy" decoding="async" onError={() => setFailed(value => Math.min(value + 1, 2))} />
    <span className="camera-thumbnail-label">{label}</span>
  </>;
}
