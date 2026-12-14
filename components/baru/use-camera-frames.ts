import {useEffect, useState, type RefObject} from 'react';
import {readMjpeg} from '@/lib/mjpeg';

export type CameraFrame = {blob: Blob; capturedAt: number};
export const frameTimeout = 20_000;

// Carry a recent home preview through client-side navigation. Never persist
// images, share them across camera IDs or count this initial still as live.
const previews = new Map<number, CameraFrame>();
const previewLifetime = 12_000;
function rememberPreview(id: number, image: CameraFrame) {
  if (previews.size >= 3) previews.delete(previews.keys().next().value!);
  previews.set(id, image);
  setTimeout(() => {
    if (previews.get(id) === image) previews.delete(id);
  }, previewLifetime);
}

async function decodeFrame(blob: Blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return {image: bitmap, width: bitmap.width, height: bitmap.height, dispose: () => bitmap.close()};
    } catch { /* Some browsers can display JPEGs they cannot decode as bitmaps. */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return {image, width: image.naturalWidth, height: image.naturalHeight, dispose: () => URL.revokeObjectURL(url)};
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function useCameraFrames({cameraId, fps, enabled, onFailure, canvas, frame, recordFrame, preview = false}: {
  cameraId: number;
  fps: number;
  enabled: boolean;
  preview?: boolean;
  onFailure: () => void;
  canvas: RefObject<HTMLCanvasElement | null>;
  frame: RefObject<CameraFrame | null>;
  recordFrame: RefObject<((canvas: HTMLCanvasElement) => void) | null>;
}) {
  const [ready, setReady] = useState(false);
  const [periodic, setPeriodic] = useState(false);
  const [lastPhoto, setLastPhoto] = useState('');

  useEffect(() => {
    frame.current = null;
    setReady(false);
    setPeriodic(false);
    setLastPhoto('');
    if (!enabled) return;
    const abort = new AbortController();
    let pending: (CameraFrame & {still: boolean}) | null = null;
    let decoding = false;
    let displayed = false;
    let lastFrame = performance.now();
    let lastDraw = -Infinity;
    const cadence = 1000 / fps;

    async function drain() {
      if (decoding) return;
      decoding = true;
      try {
        while (pending && !abort.signal.aborted) {
          const next = pending;
          pending = null;
          try {
            const decoded = await decodeFrame(next.blob);
            try {
              if (abort.signal.aborted || !canvas.current) return;
              const surface = canvas.current;
              if (surface.width !== decoded.width) surface.width = decoded.width;
              if (surface.height !== decoded.height) surface.height = decoded.height;
              const context = surface.getContext('2d', {alpha: false});
              if (!context) continue;
              context.drawImage(decoded.image, 0, 0);
              frame.current = next;
              lastFrame = performance.now();
              photoFailures = 0;
              setPeriodic(next.still);
              if (next.still) setLastPhoto(new Date(next.capturedAt).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
              recordFrame.current?.(surface);
              if (!displayed) {displayed = true; setReady(true);}
            } finally {decoded.dispose();}
          } catch { /* Skip a malformed JPEG and wait for the next one. */ }
        }
      } finally {decoding = false;}
    }

    function receive(next: CameraFrame, still = false) {
      if (abort.signal.aborted) return;
      const now = performance.now();
      if (!still && now - lastDraw < cadence - 10) return;
      lastDraw = now;
      pending = {...next, still};
      void drain();
    }

    // A slow first frame must still be allowed to finish while a photo is on screen.
    // Keep the last decoded image visible across bounded relay reconnects.
    let photoRequest: AbortController | undefined;
    let nextPhoto = performance.now() + (fps === 5 ? 3200 : 1500);
    let photoFailures = 0;
    async function photo() {
      if (photoRequest || abort.signal.aborted) return;
      const request = new AbortController();
      photoRequest = request;
      try {
        const response = await fetch('/api/stream/' + cameraId + '?mode=single', {
          cache: 'no-store', signal: AbortSignal.any([abort.signal, request.signal, AbortSignal.timeout(12000)]),
        });
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (!blob.type.startsWith('image/jpeg')) throw new Error();
        if (!request.signal.aborted) receive({blob, capturedAt: Date.now()}, true);
      } catch {
        if (!request.signal.aborted && !abort.signal.aborted && ++photoFailures >= 2 && performance.now() - lastFrame >= frameTimeout) onFailure();
      } finally {
        if (!request.signal.aborted) nextPhoto = performance.now() + (fps === 5 ? 4000 : 2000);
        photoRequest = undefined;
      }
    }

    const watchdog = window.setInterval(() => {
      const now = performance.now();
      if (now >= nextPhoto) void photo();
      if (now - lastFrame < frameTimeout) return;
      frame.current = null;
      if (displayed) {displayed = false; setReady(false);}
      if (now - lastFrame > 40000) onFailure();
    }, 500);

    async function connect() {
      let retryDelay = 250;
      while (!abort.signal.aborted) {
        let received = false;
        try {
          const response = await fetch('/api/live/' + cameraId + '?fps=' + fps, {
            cache: 'no-store', signal: abort.signal,
          });
          await readMjpeg(response, blob => {
            received = true;
            photoRequest?.abort();
            nextPhoto = performance.now() + 9000;
            receive({blob, capturedAt: Date.now()});
          });
        } catch { /* Resume after a bounded relay closes or the network drops. */ }
        if (abort.signal.aborted) break;
        if (received) retryDelay = 250;
        else {
          nextPhoto = Math.min(nextPhoto, performance.now());
          retryDelay = Math.min(15000, Math.max(1000, retryDelay * 2));
        }
        await new Promise<void>(resolve => {
          const done = () => {
            clearTimeout(timer);
            abort.signal.removeEventListener('abort', done);
            resolve();
          };
          const timer = setTimeout(done, retryDelay);
          abort.signal.addEventListener('abort', done, {once: true});
        });
      }
    }

    const recent = previews.get(cameraId);
    if (!preview && recent && Date.now() - recent.capturedAt < previewLifetime) {
      receive(recent, true);
      lastDraw = -Infinity;
    }
    void connect();
    return () => {
      if (preview && frame.current) rememberPreview(cameraId, frame.current);
      abort.abort();
      clearInterval(watchdog);
    };
  }, [cameraId, canvas, enabled, fps, frame, recordFrame, onFailure, preview]);

  return {ready, periodic, lastPhoto};
}
