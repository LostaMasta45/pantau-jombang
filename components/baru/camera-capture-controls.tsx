import {Camera, Circle, Download, LoaderCircle, Square, X} from 'lucide-react';
import {Dialog} from 'radix-ui';
import type {useCameraRecording} from './use-camera-recording';
import './camera-capture.css';

function formatDuration(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const tail = [minutes, seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  return hours ? `${hours}:${tail}` : tail;
}

export function CameraCaptureControls({ready, available, camera, saving, photoMessage, onPhoto, recording, dialogContainer, compactBusy = false}: {
  ready: boolean;
  available: boolean;
  camera: string;
  saving: boolean;
  photoMessage: string;
  onPhoto: () => void;
  recording: ReturnType<typeof useCameraRecording>;
  dialogContainer?: HTMLElement | null;
  compactBusy?: boolean;
}) {
  const {phase, note} = recording.status;
  const active = phase === 'recording';
  const completed = phase === 'ready';
  const busy = phase === 'starting' || phase === 'finalizing';
  const help = photoMessage || note || (!ready && active ? 'Menghubungkan ulang tayangan…' : '');
  return <>
    <div className="camera-capture-controls" aria-label="Foto dan rekaman kamera" role="group"
      onPointerDown={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}>
      {help && <p className="camera-capture-note" role="status">{help}</p>}
      <div className="camera-capture-bar" data-phase={phase}>
        <button type="button" disabled={!available || saving} onClick={onPhoto} aria-label="Ambil foto kamera">
          {saving ? <LoaderCircle size={17} className="spin" aria-hidden="true"/> : <Camera size={17} aria-hidden="true"/>}
          <span>Foto</span>
        </button>
        {active && <>
          <span className="camera-capture-clock" role="timer" aria-live="off"><Circle size={10} fill="currentColor" aria-hidden="true"/><span>{formatDuration(recording.seconds)}</span></span>
          <button type="button" className="camera-capture-stop" onClick={() => recording.stop()}><Square size={14} fill="currentColor" aria-hidden="true"/> Hentikan</button>
        </>}
        {busy && <span className="camera-capture-progress" role="status"><LoaderCircle size={16} className="spin" aria-hidden="true"/><span>{phase === 'starting' ? (compactBusy ? 'Menyiapkan…' : 'Menyiapkan rekaman…') : (compactBusy ? 'Memproses…' : 'Menyiapkan video…')}</span></span>}
        {phase === 'starting' && <button type="button" aria-label="Batalkan rekaman" onClick={() => recording.stop()}><X size={16} aria-hidden="true"/></button>}
        {completed && <>
          <button type="button" className="camera-capture-download" onClick={recording.download}><Download size={17} aria-hidden="true"/> Unduh video</button>
          <button type="button" aria-label={recording.downloaded ? 'Tutup hasil rekaman' : 'Buang hasil rekaman'} onClick={recording.requestDiscard}><X size={16} aria-hidden="true"/></button>
        </>}
        {phase === 'idle' && <button type="button" className="camera-capture-record" disabled={!available || !recording.supported} onClick={() => void recording.start()}
          title={!recording.supported ? 'Browser ini belum mendukung perekaman video' : undefined}>
          <Circle size={15} fill="currentColor" aria-hidden="true"/> Rekam
        </button>}
      </div>
      {phase === 'idle' && !recording.supported && <span className="camera-capture-note">Rekam belum didukung di browser ini.</span>}
    </div>
    <Dialog.Root open={recording.confirm} onOpenChange={open => {if (!open) recording.cancelLeave();}}>
      <Dialog.Portal container={dialogContainer}>
        <Dialog.Overlay className="camera-capture-dialog-overlay"/>
        <Dialog.Content className="camera-capture-dialog">
          <Dialog.Title>Rekaman {camera}</Dialog.Title>
          <Dialog.Description>{completed ? 'Unduh video atau buang rekaman untuk melanjutkan.' : 'Akhiri rekaman untuk menyiapkan video, atau kembali ke kamera.'}</Dialog.Description>
          <div>
            {completed && <button type="button" className="camera-capture-dialog-primary" onClick={recording.download}>Unduh video</button>}
            {active && <button type="button" className="camera-capture-dialog-primary" onClick={() => recording.stop()}>Hentikan rekaman</button>}
            {busy && <span role="status">Menyiapkan video…</span>}
            <button type="button" onClick={recording.discardResult}>Buang rekaman</button>
            <Dialog.Close asChild><button type="button" onClick={recording.cancelLeave}>Kembali</button></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}
