import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';
import {
  cameraFilename, canRecordCamera, cleanOldRecordings, downloadCameraFile,
  openRecordingStore, prepareRecorder, removeTemporaryRecording,
} from './camera-recording';
import {frameTimeout, type CameraFrame} from './use-camera-frames';

type Recording = {
  store: ReturnType<typeof openRecordingStore>;
  name: string;
  filename: string;
  abort: AbortController;
  recorder?: MediaRecorder;
  track?: MediaStreamTrack;
  started: number;
  lastFrameAt: number;
  tail: Promise<void>;
  pendingBytes: number;
  interrupted: string;
  writeFailed: boolean;
  finishing: boolean;
  stopTimer?: ReturnType<typeof setTimeout>;
};

type Result = {file: Blob; name: string; filename: string; downloaded: boolean};
type Phase = 'idle' | 'starting' | 'recording' | 'finalizing' | 'ready';
type Status = {phase: Phase; note: string};
export type CameraLeaveGuard = (action: () => void) => void;

export function useCameraRecording({cameraId, cameraName, fps, canvas, frame, recordFrame}: {
  cameraId: number;
  cameraName: string;
  fps: number;
  canvas: RefObject<HTMLCanvasElement | null>;
  frame: RefObject<CameraFrame | null>;
  recordFrame: RefObject<((canvas: HTMLCanvasElement) => void) | null>;
}) {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>({phase: 'idle', note: ''});
  const [seconds, setSeconds] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const phase = useRef<Phase>('idle');
  const running = useRef<Recording | null>(null);
  const result = useRef<Result | null>(null);
  const leaveAction = useRef<(() => void) | null>(null);

  const publish = useCallback((next: Phase, note = '') => {
    phase.current = next;
    setStatus({phase: next, note});
  }, []);

  const discard = useCallback(() => {
    const run = running.current;
    running.current = null;
    recordFrame.current = null;
    if (run) {
      run.abort.abort();
      clearTimeout(run.stopTimer);
      if (run.recorder && run.recorder.state !== 'inactive') run.recorder.stop();
      run.track?.stop();
      run.store.close();
      void removeTemporaryRecording(run.name);
    }
    const old = result.current;
    result.current = null;
    if (old?.downloaded) window.setTimeout(() => void removeTemporaryRecording(old.name), 120_000);
    else if (old) void removeTemporaryRecording(old.name);
  }, [recordFrame]);

  useEffect(() => {
    setSupported(canRecordCamera());
    return discard;
  }, [discard]);

  const finish = useCallback(async (run: Recording) => {
    if (running.current !== run || run.finishing) return;
    run.finishing = true;
    clearTimeout(run.stopTimer);
    run.track?.stop();
    recordFrame.current = null;
    await run.tail;
    if (running.current !== run) return;
    try {
      const file = await run.store.request({type: 'finish'});
      if (running.current !== run) return;
      if (!file?.size) throw new Error('Belum ada video yang bisa diunduh.');
      const mime = run.recorder?.mimeType.split(';')[0] || (run.filename.endsWith('.mp4') ? 'video/mp4' : 'video/webm');
      result.current = {file: file.slice(0, file.size, mime), name: run.name, filename: run.filename, downloaded: false};
      publish('ready', run.interrupted);
    } catch {
      if (running.current !== run) return;
      void removeTemporaryRecording(run.name);
      publish('idle', 'Rekaman belum dapat disimpan. Coba rekam lagi.');
    } finally {
      if (running.current === run) running.current = null;
      run.store.close();
    }
  }, [publish, recordFrame]);

  const stop = useCallback((note = '') => {
    const run = running.current;
    if (phase.current === 'starting') {
      discard();
      publish('idle', note);
      return;
    }
    if (!run?.recorder || phase.current !== 'recording') return;
    run.interrupted = note;
    setSeconds(Math.floor((performance.now() - run.started) / 1000));
    publish('finalizing', note);
    recordFrame.current = null;
    if (run.recorder.state !== 'inactive') {
      run.recorder.stop();
      run.stopTimer = setTimeout(() => void finish(run), 10_000);
    }
  }, [discard, finish, publish, recordFrame]);

  useEffect(() => {
    if (status.phase !== 'recording' && status.phase !== 'starting') return;
    const hidden = () => {
      if (document.hidden) stop('Rekaman dihentikan karena tab berpindah atau layar dikunci.');
    };
    function tick() {
      const run = running.current;
      if (!run?.recorder || phase.current !== 'recording') return;
      setSeconds(Math.floor((performance.now() - run.started) / 1000));
      if (Date.now() - run.lastFrameAt >= frameTimeout) {
        stop('Rekaman dihentikan karena tayangan terputus.');
      }
    }
    const timer = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', hidden);
    hidden();
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, [frame, status.phase, stop]);

  useEffect(() => {
    if (status.phase === 'idle' || downloaded) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [downloaded, status.phase]);

  async function start() {
    if (phase.current !== 'idle' || !supported) return;
    const date = new Date();
    publish('starting');
    setSeconds(0);
    setDownloaded(false);
    let run: Recording | undefined;
    try {
      run = {
        store: openRecordingStore(), name: 'capture-' + crypto.randomUUID(),
        abort: new AbortController(),
        filename: '', started: 0, lastFrameAt: 0, pendingBytes: 0, tail: Promise.resolve(),
        interrupted: '', writeFailed: false, finishing: false,
      };
      running.current = run;
      void cleanOldRecordings();
      await run.store.request({type: 'open', name: run.name});
      if (running.current !== run) return;
      if (!frame.current || Date.now() - frame.current.capturedAt >= frameTimeout) {
        const signal = AbortSignal.any([run.abort.signal, AbortSignal.timeout(frameTimeout)]);
        await new Promise<void>((resolve, reject) => {
          const cleanup = () => {
            signal.removeEventListener('abort', failed);
            if (recordFrame.current === received) recordFrame.current = null;
          };
          const failed = () => {
            cleanup();
            reject(new Error('Tayangan belum siap direkam. Coba lagi saat gambar muncul.'));
          };
          const received = () => {cleanup(); resolve();};
          recordFrame.current = received;
          if (signal.aborted) failed();
          else signal.addEventListener('abort', failed, {once: true});
        });
      }
      if (running.current !== run) return;
      if (document.hidden || !frame.current || !canvas.current) throw new Error('Tayangan belum siap direkam.');
      const {recorder, track, draw, extension} = prepareRecorder(canvas.current, fps);
      const active = run;
      active.recorder = recorder;
      active.track = track;
      active.filename = cameraFilename(cameraId, cameraName, date, extension);
      recorder.ondataavailable = ({data}) => {
        if (!data.size || running.current !== active || active.writeFailed) return;
        active.pendingBytes += data.size;
        active.tail = active.tail.then(async () => {
          if (running.current !== active || active.writeFailed) return;
          try {await active.store.request({type: 'append', chunk: data});}
          catch {
            active.writeFailed = true;
            active.interrupted = 'Penyimpanan perangkat penuh atau tidak dapat ditulis.';
            stop(active.interrupted);
          } finally {active.pendingBytes -= data.size;}
        });
        if (active.pendingBytes > 24_000_000) stop('Penyimpanan tidak bisa mengikuti laju rekaman.');
      };
      recorder.onstop = () => {
        if (running.current !== active) return;
        if (phase.current === 'recording') publish('finalizing', active.interrupted);
        void finish(active);
      };
      recorder.onerror = () => {
        active.interrupted = 'Perekam browser terhenti. Bagian yang tersedia disiapkan.';
        stop(active.interrupted);
      };
      active.started = performance.now();
      active.lastFrameAt = frame.current.capturedAt;
      recordFrame.current = surface => {
        active.lastFrameAt = frame.current?.capturedAt ?? active.lastFrameAt;
        draw(surface);
      };
      draw(canvas.current);
      publish('recording');
    } catch (error) {
      if (run && running.current !== run) return;
      discard();
      publish('idle', error instanceof Error ? error.message : 'Rekaman tidak bisa dimulai.');
    }
  }

  const guard = useCallback<CameraLeaveGuard>(action => {
    if (phase.current === 'idle' || result.current?.downloaded) {
      if (result.current?.downloaded) {
        discard();
        publish('idle');
        setDownloaded(false);
      }
      action();
      return;
    }
    leaveAction.current = action;
    setConfirm(true);
  }, [discard, publish]);

  function cancelLeave() {
    leaveAction.current = null;
    setConfirm(false);
  }

  function discardResult() {
    const next = leaveAction.current;
    cancelLeave();
    discard();
    publish('idle');
    setDownloaded(false);
    next?.();
  }

  function download() {
    const recorded = result.current;
    if (!recorded) return;
    try {downloadCameraFile(recorded.file, recorded.filename);}
    catch {publish('ready', 'Unduhan belum dapat dimulai. Coba unduh kembali.'); return;}
    recorded.downloaded = true;
    setDownloaded(true);
    const next = leaveAction.current;
    if (next) discardResult();
    else cancelLeave();
  }

  function requestDiscard() {
    if (result.current?.downloaded) discardResult();
    else setConfirm(true);
  }

  return {supported, status, seconds, confirm, downloaded, guard, start, stop, download, cancelLeave, discardResult, requestDiscard};
}
