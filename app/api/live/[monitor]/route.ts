import {cameraById} from '@/lib/catalog';
import {publicError} from '@/lib/upstream';
import {streamHub} from '@/lib/stream-hub';

export const runtime = 'nodejs';
export const maxDuration = 60;
const boundary = 'JombangFrame';

export async function GET(request: Request, {params}: {params: Promise<{monitor: string}>}) {
  const {monitor} = await params;
  const camera = cameraById.get(Number(monitor));
  const headers = {'Cache-Control':'private, no-store, no-transform', 'X-Content-Type-Options':'nosniff'};
  if (!/^\d{1,4}$/.test(monitor) || !camera) {
    return Response.json({error:'Kamera tidak terdaftar.'}, {status:404, headers});
  }

  const fps = new URL(request.url).searchParams.get('fps') === '5' ? 5 : 10;
  const stop = new AbortController();
  const signal = AbortSignal.any([request.signal, stop.signal, AbortSignal.timeout(55_000)]);
  const frames = streamHub.subscribe(camera.monitorId, signal);
  const firstTimeout = setTimeout(() => stop.abort(), 18_000);
  try {
    // Validate and deliver the very same first frame. Never open a second probe.
    const first = await frames.next();
    if (first.done) throw new Error('No camera frame');
    let next: Buffer | undefined = first.value;
    let sent = 0;
    let last = -Infinity;
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try {
          while (!cancelled && !signal.aborted && sent < 48_000_000) {
            if (!next) {
              const part = await frames.next();
              if (part.done || cancelled) break;
              next = part.value;
            }
            const jpeg = next;
            next = undefined;
            const now = performance.now();
            if (now - last < 1000 / fps - 5) continue;
            last = now;
            const header = Buffer.from('--' + boundary + '\r\nContent-Type: image/jpeg\r\nContent-Length: ' + jpeg.length + '\r\n\r\n');
            sent += jpeg.length;
            controller.enqueue(Buffer.concat([header, jpeg, Buffer.from('\r\n')]));
            return;
          }
        } catch { /* The player reconnects on a closed multipart response. */ }
        stop.abort();
        await frames.return(undefined).catch(() => {});
        if (!cancelled) controller.close();
      },
      cancel() {
        cancelled = true;
        stop.abort();
        return frames.return(undefined).then(() => {}, () => {});
      },
    });
    return new Response(body, {headers:{...headers, 'Content-Type':'multipart/x-mixed-replace; boundary=' + boundary, 'X-Accel-Buffering':'no'}});
  } catch (error) {
    stop.abort();
    return Response.json({error:publicError(error)}, {status:503, headers});
  } finally { clearTimeout(firstTimeout); }
}
