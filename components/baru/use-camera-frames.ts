import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';
import {readMjpeg} from '@/lib/mjpeg';

export type CameraFrame = {blob: Blob; capturedAt: number};
export const frameTimeout = 20_000;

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

export function useCameraFrames({cameraId, fps, enabled, periodic, canvas, frame, recordFrame}: {
  cameraId: number;
  fps: number;
  enabled: boolean;
  periodic: boolean;
  canvas: RefObject<HTMLCanvasElement | null>;
  frame: RefObject<CameraFrame | null>;
  recordFrame: RefObject<((canvas: HTMLCanvasElement) => void) | null>;
}) {
  const periodicFrame = useRef<CameraFrame | null>(null);
  const queue = useRef<((frame: CameraFrame) => void) | null>(null);
  const [ready, setReady] = useState(false);

  const acceptPeriodic = useCallback((capture: CameraFrame) => {
    periodicFrame.current = capture;
    queue.current?.(capture);
  }, []);
  const resetPeriodic = useCallback(() => {periodicFrame.current = null;}, []);

  useEffect(() => {
    if (!enabled) {
      queue.current = null;
      frame.current = null;
      setReady(false);
      return;
    }
    const abort = new AbortController();
    let pending: CameraFrame | null = null;
    let decoding = false;
    let displayed = false;
    let lastFrame = performance.now();
    let lastDraw = -Infinity;
    let connection: AbortController | undefined;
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
              recordFrame.current?.(surface);
              if (!displayed) {displayed = true; setReady(true);}
            } finally {decoded.dispose();}
          } catch { /* Skip a malformed JPEG and wait for the next one. */ }
        }
      } finally {decoding = false;}
    }

    function receive(next: CameraFrame) {
      if (abort.signal.aborted) return;
      pending = next;
      const now = performance.now();
      if (!periodic && now - lastDraw < cadence - 10) return;
      lastDraw = now;
      void drain();
    }

    const watchdog = window.setInterval(() => {
      if (performance.now() - lastFrame < frameTimeout) return;
      frame.current = null;
      if (displayed) {displayed = false; setReady(false);}
    }, 1000);

    async function connect() {
      let retryDelay = 350;
      while (!abort.signal.aborted) {
        connection = new AbortController();
        try {
          const response = await fetch(`/api/live/${cameraId}?fps=${fps}&capture=1`, {
            cache: 'no-store',
            signal: AbortSignal.any([abort.signal, connection.signal]),
          });
          await readMjpeg(response, blob => {
            retryDelay = 350;
            receive({blob, capturedAt: Date.now()});
          });
        } catch { /* A bounded relay is replaced without resetting the recorder. */ }
        if (abort.signal.aborted) break;
        await new Promise<void>(resolve => {
          const done = () => {
            clearTimeout(timer);
            abort.signal.removeEventListener('abort', done);
            resolve();
          };
          const timer = setTimeout(done, retryDelay);
          abort.signal.addEventListener('abort', done, {once: true});
        });
        retryDelay = Math.min(3000, retryDelay * 2);
      }
    }

    if (periodic) {
      queue.current = receive;
      const latest = periodicFrame.current;
      if (latest && Date.now() - latest.capturedAt < frameTimeout) receive(latest);
    } else {
      void connect();
    }
    return () => {
      abort.abort();
      connection?.abort();
      clearInterval(watchdog);
      queue.current = null;
    };
  }, [cameraId, canvas, enabled, fps, frame, periodic, recordFrame]);

  return {ready, acceptPeriodic, resetPeriodic};
}
