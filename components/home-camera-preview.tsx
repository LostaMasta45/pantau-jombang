'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {Radio, WifiOff} from 'lucide-react';
import {useCameraFrames, type CameraFrame} from './baru/use-camera-frames';
import {openPlayback} from '@/lib/playback';
import {CameraLoader} from '@/components/camera-loader';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import type {Camera as CameraRecord} from '@/lib/catalog';

type Phase = 'connecting' | 'live' | 'unavailable';

export function HomeCameraPreview({cameraId, name, snapshot, onUnavailable, onRecovered}: {cameraId: number; name: string; snapshot: CameraRecord['snapshot']; onUnavailable?: (id: number) => void; onRecovered?: (id: number) => void}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<'connecting' | 'ready' | 'unavailable'>('connecting');
  const retryAttempts = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<CameraFrame | null>(null);
  const recordFrame = useRef<null>(null);
  const fail = useCallback(() => {
    retryAttempts.current = Math.min(retryAttempts.current + 1, 3);
    setStatus('unavailable');
    onUnavailable?.(cameraId);
  }, [cameraId, onUnavailable]);
  const {ready, periodic} = useCameraFrames({
    cameraId, fps: 5, preview: true, enabled: active && status === 'ready', onFailure: fail,
    canvas, frame, recordFrame,
  });
  const phase: Phase = status === 'unavailable' ? 'unavailable' : ready && status === 'ready' ? 'live' : 'connecting';
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (phase === 'live') {
      retryAttempts.current = 0;
      onRecovered?.(cameraId);
    }
  }, [phase, cameraId, onRecovered]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let inView = false;
    const update = () => {
      const next = inView && !document.hidden;
      if (!next) setStatus(previous => (previous === 'unavailable' ? 'unavailable' : 'connecting'));
      setActive(next);
    };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, {threshold: 0.05});
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    setStatus('connecting');
    openPlayback(cameraId, 5, abort.signal).then(() => {
      if (!abort.signal.aborted) setStatus('ready');
    }).catch(() => { if (!abort.signal.aborted) fail(); });
    return () => abort.abort();
  }, [active, cameraId, fail, retry]);

  useEffect(() => {
    if (!active || status !== 'unavailable') return;
    const backoffMs = Math.min(120_000, 30_000 * 2 ** Math.max(0, retryAttempts.current - 1));
    const timer = setTimeout(() => setRetry(value => value + 1), backoffMs);
    return () => clearTimeout(timer);
  }, [active, status, retry]);

  const live = active && phase === 'live';
  const unavailable = active && phase === 'unavailable';
  const label = !active ? 'FOTO SAMPUL' : live ? periodic ? 'FOTO BERKALA' : 'LIVE' : unavailable ? 'TIDAK TERSEDIA' : 'MENGHUBUNGKAN';

  return <>
    {!live && <div className="home-camera-poster"><CameraThumbnail camera={{id:cameraId,name,snapshot}} sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 980px) 50vw, 33vw" /></div>}
    <div ref={host} className="home-camera-stream" data-live={live}><canvas ref={canvas} role="img" aria-label={'Tayangan ' + name}/></div>
    {active && phase === 'connecting' && <div className="home-camera-loading"><CameraLoader name={name} compact /></div>}
    {unavailable && <div className="home-camera-empty home-camera-preview-state home-camera-unavailable">
      <WifiOff size={20} aria-hidden="true"/>
      <span>Sumber live belum tersedia</span>
      <small>Foto arsip · memeriksa ulang otomatis</small>
    </div>}
    <span className="home-live-badge" data-live={live} data-status={unavailable?'unavailable':phase} role="status"><Radio size={12} aria-hidden="true"/>{label}</span>
  </>;
}
