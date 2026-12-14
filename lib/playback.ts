export type Descriptor = {kind: 'mjpeg'; src: string; fallbackSrc: string};

export async function openPlayback(cameraId: number, fps: number, signal: AbortSignal): Promise<Descriptor> {
  const response = await fetch('/api/playback', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({cameraId, fps}), signal: AbortSignal.any([signal, AbortSignal.timeout(19000)]),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Sumber belum mengirim tayangan.');
  if (body.kind !== 'mjpeg' || body.src !== `/api/live/${cameraId}?fps=${fps === 5 ? 5 : 10}`
    || body.fallbackSrc !== `/api/stream/${cameraId}?mode=single`) {
    throw new Error('Alamat tayangan tidak valid.');
  }
  return body;
}
