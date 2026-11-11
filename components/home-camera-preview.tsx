'use client';

import {useEffect, useRef, useState} from 'react';
import {Radio, WifiOff} from 'lucide-react';
import {CameraLoader} from '@/components/camera-loader';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import type {Camera as CameraRecord} from '@/lib/catalog';

type Phase = 'connecting' | 'live' | 'unavailable';

export function HomeCameraPreview({cameraId, name, snapshot, onUnavailable}: {cameraId: number; name: string; snapshot: CameraRecord['snapshot']; onUnavailable?: (id: number) => void}) {
  const host = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<Phase>('connecting');
  const [periodic, setPeriodic] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let inView = false;
    const update = () => {
      const next = inView && !document.hidden;
      if (!next) setPhase('connecting');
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
    if (!active || !host.current) return;
    const container = host.current;
    const abort = new AbortController();
    const image = new window.Image();
    let poll: ReturnType<typeof setInterval> | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let frameTimer: ReturnType<typeof setTimeout> | undefined;
    let relayTimer: ReturnType<typeof setTimeout> | undefined;
    let objectUrl: string | null = null;
    let stage: 'direct' | 'relay' | 'frames' = 'direct';
    let frameFailures = 0;
    let failed = false;
    setPhase('connecting');
    setPeriodic(false);

    function unavailable() {
      if (abort.signal.aborted || failed) return;
      failed = true;
      clearInterval(poll);
      clearTimeout(timeout);
      clearTimeout(reconnect);
      clearTimeout(frameTimer);
      clearTimeout(relayTimer);
      image.removeAttribute('src');
      image.remove();
      setPhase('unavailable');
      onUnavailable?.(cameraId);
      reconnect = setTimeout(() => setRetry(value => value + 1), 30000);
    }

    async function frame() {
      try {
        const response = await fetch(`/api/stream/${cameraId}?mode=single`, {
          cache: 'no-store', signal: AbortSignal.any([abort.signal, AbortSignal.timeout(18000)]),
        });
        if (!response.ok) throw new Error('Frame unavailable');
        const blob = await response.blob();
        if (!blob.type.startsWith('image/jpeg')) throw new Error('Invalid frame');
        if (abort.signal.aborted) return;
        const next = URL.createObjectURL(blob);
        const decoded = new Image();
        decoded.src = next;
        try { await decoded.decode(); }
        catch (error) { URL.revokeObjectURL(next); throw error; }
        if (abort.signal.aborted) { URL.revokeObjectURL(next); return; }
        const previous = objectUrl;
        objectUrl = next;
        image.src = next;
        if (previous) URL.revokeObjectURL(previous);
        frameFailures = 0;
        setPhase('live');
      } catch {
        if (abort.signal.aborted) return;
        if (++frameFailures >= 2) { unavailable(); return; }
      }
      if (!abort.signal.aborted) frameTimer = setTimeout(frame, 4000);
    }

    function fallback() {
      if (abort.signal.aborted || failed) return;
      clearInterval(poll);
      clearTimeout(timeout);
      clearTimeout(relayTimer);
      setPhase('connecting');
      image.onerror = null;
      image.removeAttribute('src');
      if (stage === 'direct') {
        stage = 'relay';
        stream(`/api/live/${cameraId}?fps=5`);
      } else {
        stage = 'frames';
        setPeriodic(true);
        void frame();
      }
    }

    function stream(src: string) {
      clearInterval(poll);
      clearTimeout(timeout);
      clearTimeout(relayTimer);
      image.onerror = fallback;
      image.src = src;
      if (!image.isConnected) container.appendChild(image);
      // MJPEG can deliver frames before it emits a load event.
      poll = setInterval(() => {
        if (!image.naturalWidth || failed) return;
        clearInterval(poll);
        clearTimeout(timeout);
        setPhase('live');
      }, 200);
      timeout = setTimeout(fallback, 6000);
      if (stage === 'relay') relayTimer = setTimeout(() => stream(`/api/live/${cameraId}?fps=5&connection=${Date.now()}`), 13000);
    }

    async function connect() {
      try {
        const response = await fetch('/api/playback', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({cameraId, fps: 5}),
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(19000)]),
        });
        if (!response.ok) throw new Error('Source unavailable');
        const descriptor = await response.json();
        const url = new URL(descriptor.src);
        if (url.protocol !== 'https:' || url.hostname !== 'cctv.jombangkab.go.id'
          || url.pathname !== '/zm/cgi-bin/nph-zms' || !Number.isFinite(descriptor.expiresAt)) {
          throw new Error('Invalid playback source');
        }
        if (abort.signal.aborted) return;
        image.alt = `Tayangan live ${name}`;
        image.referrerPolicy = 'no-referrer';
        if (descriptor.framesOnly) {
          stage = 'frames';
          setPeriodic(true);
          container.appendChild(image);
          void frame();
        } else stream(url.href);
        reconnect = setTimeout(() => setRetry(value => value + 1),
          Math.max(30000, Math.min(descriptor.expiresAt - Date.now() - 120000, 7200000)));
      } catch {
        unavailable();
      }
    }

    void connect();
    return () => {
      abort.abort();
      clearInterval(poll);
      clearTimeout(timeout);
      clearTimeout(reconnect);
      clearTimeout(frameTimer);
      clearTimeout(relayTimer);
      image.onerror = null;
      image.removeAttribute('src');
      image.remove();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [active, cameraId, name, retry, onUnavailable]);

  const live = active && phase === 'live';
  const unavailable = active && phase === 'unavailable';
  const label = !active ? 'FOTO SAMPUL' : live ? periodic ? 'FOTO BERKALA' : 'LIVE' : unavailable ? 'TIDAK TERSEDIA' : 'MENGHUBUNGKAN';

  return <>
    {!live && <div className="home-camera-poster"><CameraThumbnail camera={{id:cameraId,name,snapshot}} sizes="(max-width: 699px) calc(100vw - 40px), (max-width: 980px) 50vw, 33vw" /></div>}
    <div ref={host} className="home-camera-stream" data-live={live}/>
    {active && phase === 'connecting' && <div className="home-camera-loading"><CameraLoader name={name} compact /></div>}
    {unavailable && <div className="home-camera-empty home-camera-preview-state home-camera-unavailable">
      <WifiOff size={20} aria-hidden="true"/>
      <span>Sumber live belum tersedia</span>
      <small>Mencoba kembali secara otomatis</small>
    </div>}
    <span className="home-live-badge" data-live={live} data-status={unavailable?'unavailable':phase} role="status"><Radio size={12} aria-hidden="true"/>{label}</span>
  </>;
}
