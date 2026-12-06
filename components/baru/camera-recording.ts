import type {StorageRequest, StorageResponse} from './camera-recording-store.worker';

const formats = [
  {mime: 'video/mp4;codecs=avc1.42001f', extension: 'mp4'},
  {mime: 'video/mp4', extension: 'mp4'},
  {mime: 'video/webm;codecs=vp8', extension: 'webm'},
  {mime: 'video/webm', extension: 'webm'},
];

export function canRecordCamera() {
  return typeof MediaRecorder !== 'undefined'
    && typeof HTMLCanvasElement.prototype.captureStream === 'function'
    && typeof navigator.storage?.getDirectory === 'function'
    && formats.some(format => MediaRecorder.isTypeSupported(format.mime));
}

export function cameraFilename(cameraId: number, cameraName: string, date: Date, extension: string) {
  const stamp = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(date).replace(' ', '_').replaceAll(':', '-');
  const slug = cameraName.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-|-$/g, '');
  return `pantau-jombang-${cameraId}${slug ? '-' + slug : ''}-${stamp}-WIB.${extension}`;
}

export function downloadCameraFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function removeTemporaryRecording(name: string) {
  try {
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle('pantau-recordings');
    await directory.removeEntry(name);
  } catch { /* There is nothing to clean up if storage is unavailable. */ }
}

export async function cleanOldRecordings() {
  try {
    const root = await navigator.storage.getDirectory();
    const directory = await root.getDirectoryHandle('pantau-recordings');
    const files = directory as FileSystemDirectoryHandle & {values(): AsyncIterable<FileSystemHandle>};
    const cutoff = Date.now() - 86_400_000;
    for await (const entry of files.values()) {
      if (entry.kind !== 'file' || !entry.name.startsWith('capture-')) continue;
      const file = await (entry as FileSystemFileHandle).getFile();
      if (file.lastModified < cutoff) await directory.removeEntry(entry.name).catch(() => {});
    }
  } catch { /* The first recording creates the directory. */ }
}

export function openRecordingStore() {
  const worker = new Worker(new URL('./camera-recording-store.worker.ts', import.meta.url), {type: 'module'});
  let pending: ((result: StorageResponse) => void) | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  const complete = (result: StorageResponse) => {
    const resolve = pending;
    pending = undefined;
    clearTimeout(timeout);
    resolve?.(result);
  };
  worker.onmessage = (event: MessageEvent<StorageResponse>) => complete(event.data);
  function close() {
    closed = true;
    worker.terminate();
    complete({ok: false, reason: 'storage'});
  }
  worker.onerror = close;
  worker.onmessageerror = close;
  async function request(message: StorageRequest) {
    if (closed || pending) throw new Error('Penyimpanan rekaman tidak tersedia.');
    const result = await new Promise<StorageResponse>(resolve => {
      pending = resolve;
      timeout = setTimeout(close, 15_000);
      try {worker.postMessage(message);} catch {close();}
    });
    if (!result.ok) throw new Error('Penyimpanan rekaman tidak tersedia.');
    return result.file;
  }
  return {request, close};
}

export function prepareRecorder(source: HTMLCanvasElement, fps: number) {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1280 / source.width, 720 / source.height);
  canvas.width = Math.max(2, Math.floor(source.width * scale / 2) * 2);
  canvas.height = Math.max(2, Math.floor(source.height * scale / 2) * 2);
  const context = canvas.getContext('2d', {alpha: false});
  if (!context) throw new Error('Perekam tidak tersedia.');

  const preview = canvas.captureStream(fps);
  const track = preview.getVideoTracks()[0];
  if (!track) throw new Error('Trek rekaman kamera tidak tersedia.');
  let lastDraw = -Infinity;
  const draw = (frame: HTMLCanvasElement) => {
    const now = performance.now();
    if (now - lastDraw < 1000 / fps - 2) return;
    lastDraw = now;
    const fit = Math.min(canvas.width / frame.width, canvas.height / frame.height);
    const width = frame.width * fit;
    const height = frame.height * fit;
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(frame, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  };

  for (const format of formats) {
    if (!MediaRecorder.isTypeSupported(format.mime)) continue;
    try {
      const recorder = new MediaRecorder(preview, {mimeType: format.mime, videoBitsPerSecond: 2_500_000});
      // The recorder queues media events, so the caller can attach handlers in this turn.
      recorder.start(1000);
      return {recorder, track, draw, extension: format.extension};
    } catch { /* The next format may work with this canvas track. */ }
  }
  preview.getTracks().forEach(item => item.stop());
  throw new Error('Format rekaman tidak didukung browser ini.');
}
