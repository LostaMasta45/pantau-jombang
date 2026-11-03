'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import {MapPin, ShieldCheck} from 'lucide-react';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import type {AnalyticsEvent, CameraPhase} from '@/lib/analytics/types';
import {observedCamera} from '@/lib/analytics/client';
import './visitor-analytics.css';

const preferenceKey = 'pantau:location-choice';
function read(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* Storage can be unavailable in private mode. */ } }
let queue: Promise<unknown> = Promise.resolve();
async function send(event: AnalyticsEvent): Promise<{visitId?: string} | null> {
  const job = async () => {
    const request = async () => {
      const response = await fetch('/api/analytics/events', {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(event), credentials: 'same-origin', signal: AbortSignal.timeout(8000)});
      if (!response.ok || response.status === 204) return null;
      return response.json() as Promise<{visitId?: string}>;
    };
    // Serializes the first cookie-setting request across tabs, as well as this tab's queue.
    return navigator.locks ? navigator.locks.request('pantau:visitor-write', request) : request();
  };
  const pending = queue.then(job, job).catch(() => null);
  queue = pending; return pending;
}
async function locationRequest(method: 'POST' | 'DELETE', body?: Record<string, unknown>) {
  const response = await fetch('/api/analytics/location', {method, credentials: 'same-origin',
    headers: body ? {'Content-Type': 'application/json'} : undefined, body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000)});
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Permintaan belum berhasil.');
  return result as {revision?: number};
}

export function VisitorAnalytics() {
  const path = usePathname();
  const [enabled, setEnabled] = useState(false); const [visitId, setVisitId] = useState<string>();
  const [open, setOpen] = useState(false); const [choice, setChoice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const epoch = useRef(0); const working = useRef(false); const autoVisit = useRef('');
  const camera = useRef<{cameraId: number; status: CameraPhase} | undefined>(undefined);
  const visit = useRef<string | undefined>(undefined);
  useEffect(() => { visit.current = visitId; }, [visitId]);

  const revoke = useCallback(async () => {
    ++epoch.current; setBusy(true); working.current = true;
    write(preferenceKey, 'revoked'); write('pantau:location-delete-pending', 'true'); setChoice('revoked');
    try {
      await locationRequest('DELETE'); write('pantau:location-delete-pending', 'false');
      setMessage('Persetujuan dicabut dan lokasi browser ini sudah dihapus.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Penghapusan belum berhasil. Coba lagi.'); }
    finally { working.current = false; setBusy(false); }
  }, []);

  useEffect(() => {
    let alive = true; setChoice(read(preferenceKey));
    void fetch('/api/analytics/config', {cache: 'no-store'}).then(r => r.json()).then(value => { if (alive) setEnabled(value.enabled === true); }).catch(() => {});
    const manage = () => { setMessage(''); setChoice(read(preferenceKey)); setOpen(true); };
    const storage = (event: StorageEvent) => {
      if (event.key !== preferenceKey) return;
      setChoice(event.newValue);
      if (event.newValue !== 'granted') {++epoch.current; working.current = false; setBusy(false);}
    };
    window.addEventListener('pantau:privacy', manage); window.addEventListener('storage', storage);
    if (read('pantau:location-delete-pending') === 'true') void revoke();
    return () => { alive = false; window.removeEventListener('pantau:privacy', manage); window.removeEventListener('storage', storage); };
  }, [revoke]);

  useEffect(() => {
    if (!enabled || (path !== '/' && path !== '/pantau')) return;
    let alive = true; camera.current = undefined;
    const page = path;
    const track = async (kind: AnalyticsEvent['kind'], details: Partial<AnalyticsEvent> = {}) => {
      const result = await send({id: crypto.randomUUID(), kind, path: page, ...details});
      if (alive && result?.visitId) setVisitId(result.visitId);
    };
    let viewed = false;
    const heartbeat = () => {
      if (document.hidden) return;
      if (!viewed) {viewed = true; void track('page_view');}
      else void track('heartbeat', camera.current);
    };
    heartbeat();
    const timer = setInterval(heartbeat, 30000);
    const cameraEvent = (event: Event) => {
      const next = (event as CustomEvent<{cameraId: number; status: CameraPhase; closed?: boolean}>).detail;
      if (!next || page !== '/pantau') return;
      if (document.hidden && !viewed) return;
      if (next.closed) {
        if (camera.current?.cameraId === next.cameraId) void track('camera_status', {cameraId: next.cameraId, status: 'paused'});
        camera.current = undefined; return;
      }
      if (camera.current?.cameraId !== next.cameraId) void track('camera_open', next);
      if (camera.current?.cameraId !== next.cameraId || camera.current?.status !== next.status) void track('camera_status', next);
      camera.current = next;
    };
    window.addEventListener('pantau:camera', cameraEvent); document.addEventListener('visibilitychange', heartbeat);
    const existingCamera = page === '/pantau' ? observedCamera() : undefined;
    if (existingCamera && existingCamera.status !== 'paused') cameraEvent(new CustomEvent('pantau:camera', {detail: existingCamera}));
    return () => { alive = false; clearInterval(timer); window.removeEventListener('pantau:camera', cameraEvent); document.removeEventListener('visibilitychange', heartbeat); };
  }, [enabled, path]);

  useEffect(() => {
    if (!enabled || !visitId || choice || (path !== '/' && path !== '/pantau')) return;
    const interact = () => {
      window.removeEventListener('pointerdown', interact); window.removeEventListener('keydown', interact);
      setOpen(true);
    };
    window.addEventListener('pointerdown', interact, {once: true}); window.addEventListener('keydown', interact, {once: true});
    return () => { window.removeEventListener('pointerdown', interact); window.removeEventListener('keydown', interact); };
  }, [enabled, visitId, choice, path]);

  const share = useCallback(async (automatic = false) => {
    if (working.current || !enabled || !visit.current) return;
    if (!navigator.geolocation) { setMessage('Browser ini belum mendukung lokasi. Kamu tetap bisa menjelajah.'); return; }
    const version = ++epoch.current; working.current = true; setBusy(true); setMessage('Meminta lokasi perkiraan…');
    const currentVisit = visit.current;
    try {
      // Invoke on the click itself. Raw coordinates never leave this callback's local scope.
      const position = new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject,
        {enableHighAccuracy: false, timeout: 10000, maximumAge: 0}));
      const consent = queue.then(() => locationRequest('POST', {action: 'consent'}));
      const [point, authorization] = await Promise.all([position, consent]);
      if (version !== epoch.current || read(preferenceKey) === 'revoked' && automatic) return;
      if (authorization.revision === undefined) throw new Error('Persetujuan belum tersimpan.');
      await locationRequest('POST', {action: 'location', revision: authorization.revision,
        lat: Math.round(point.coords.latitude*100)/100, lng: Math.round(point.coords.longitude*100)/100,
        accuracy: Math.max(800, point.coords.accuracy)});
      if (version !== epoch.current) return;
      write(preferenceKey, 'granted'); write('pantau:location-visit', currentVisit);
      setChoice('granted'); setMessage('Terima kasih. Hanya area perkiraan yang dibagikan ke superadmin.');
    } catch (error) {
      if (version !== epoch.current) return;
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
      setMessage(code === 1 ? 'Izin lokasi ditolak. Semua fitur tetap bisa digunakan.' : code === 3 ? 'Lokasi terlalu lama merespons. Kamu bisa mencoba lagi.' : error instanceof Error ? error.message : 'Lokasi belum tersedia. Kamu tetap bisa menjelajah.');
      if (code === 1) {
        // Clear any location shared earlier, including a concurrent request from another tab.
        await revoke(); write(preferenceKey, 'denied'); setChoice('denied');
        setMessage('Izin lokasi ditolak. Semua fitur tetap bisa digunakan.');
      }
    } finally { if (version === epoch.current) { working.current = false; setBusy(false); } }
  }, [enabled, revoke]);

  useEffect(() => {
    let permission: PermissionStatus | undefined; let alive = true;
    void navigator.permissions?.query({name: 'geolocation'}).then(value => {
      if (!alive) return; permission = value;
      value.onchange = () => {if (value.state === 'denied' && read(preferenceKey) === 'granted') void revoke();};
      if (value.state === 'denied' && read(preferenceKey) === 'granted') void revoke();
    }).catch(() => {});
    return () => {alive = false; if (permission) permission.onchange = null;};
  }, [revoke]);

  useEffect(() => {
    if (!enabled || !visitId || choice !== 'granted' || read('pantau:location-visit') === visitId || autoVisit.current === visitId
      || (path !== '/' && path !== '/pantau')) return;
    autoVisit.current = visitId;
    void navigator.permissions?.query({name: 'geolocation'}).then(permission => {
      if (permission.state === 'granted' && read(preferenceKey) === 'granted') void share(true);
    }).catch(() => {});
  }, [enabled, visitId, choice, path, share]);

  const dismiss = () => {
    if (busy) return;
    if (!choice) { write(preferenceKey, 'skipped'); setChoice('skipped'); }
    setOpen(false);
  };
  return <Dialog open={open} onOpenChange={value => value ? setOpen(true) : dismiss()}>
    <DialogContent className="visitor-consent" overlayClassName="visitor-consent-overlay" closeLabel="Tutup pengaturan lokasi" onInteractOutside={event => {if (busy) event.preventDefault();}} onEscapeKeyDown={event => {if (busy) event.preventDefault();}}>
      <span className="visitor-consent-icon"><MapPin size={25}/></span>
      <DialogTitle>{choice === 'granted' ? 'Lokasi yang kamu bagikan.' : 'Boleh bagikan lokasi perkiraanmu?'}</DialogTitle>
      <DialogDescription>Lokasi sekitar 1 km akan terlihat oleh superadmin untuk mengetahui persebaran pengunjung. Ini opsional; kamu tetap bisa menggunakan semua fitur tanpa membagikan lokasi.</DialogDescription>
      <p className="visitor-consent-detail"><ShieldCheck size={17}/>Diambil sekali per sesi berizin, tanpa melacak pergerakan. Lokasi ditampilkan hingga 24 jam, dibersihkan berkala, dan dapat kamu hapus kapan saja.</p>
      {!enabled && <p className="visitor-consent-message">Berbagi lokasi belum tersedia saat ini.</p>}
      {enabled && !visitId && <p className="visitor-consent-message">Buka <a href="/">beranda</a> untuk memulai sesi dan membagikan lokasi. Pencabutan izin tetap tersedia di sini.</p>}
      {message && <p className="visitor-consent-message" role="status">{message}</p>}
      <div className="visitor-consent-actions">
        <button type="button" className="visitor-consent-primary" disabled={busy || !enabled || !visitId} onClick={() => void share()}>{busy ? 'Memproses…' : choice === 'granted' ? 'Perbarui lokasi' : 'Bagikan lokasi'}</button>
        {choice === 'granted' || readPending(choice) ? <button type="button" disabled={busy} onClick={() => void revoke()}>Cabut izin & hapus lokasi</button> : <button type="button" disabled={busy} onClick={dismiss}>Lewati</button>}
      </div>
      <a href="/privasi" className="visitor-privacy-link" onClick={() => setOpen(false)}>Baca informasi privasi</a>
    </DialogContent>
  </Dialog>;
}
function readPending(choice: string | null) { return choice === 'revoked'; }

export function PrivacyButton() {
  return <button type="button" className="privacy-manage-button" onClick={() => window.dispatchEvent(new Event('pantau:privacy'))}>Privasi & lokasi</button>;
}
