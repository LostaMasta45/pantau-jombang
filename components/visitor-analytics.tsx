'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import type {AnalyticsEvent, CameraPhase} from '@/lib/analytics/types';
import {observedCamera} from '@/lib/analytics/client';
import './visitor-analytics.css';

const preferenceKey = 'pantau:location-choice';
const locationChangeEvent = 'pantau:location-choice';
const memoryStorage = new Map<string, string>();
function read(key: string) { try { return localStorage.getItem(key); } catch { return memoryStorage.get(key) ?? null; } }
function write(key: string, value: string) { memoryStorage.set(key, value); try { localStorage.setItem(key, value); } catch { /* Keep the choice for this page when storage is unavailable. */ } }
function chooseLocation(value: string) {
  write(preferenceKey, value);
  window.dispatchEvent(new Event(locationChangeEvent));
}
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

async function revokeLocation() {
  chooseLocation('revoked'); write('pantau:location-delete-pending', 'true');
  await locationRequest('DELETE');
  write('pantau:location-delete-pending', 'false');
}

export function VisitorAnalytics() {
  const path = usePathname();
  const [enabled, setEnabled] = useState(false); const [visitId, setVisitId] = useState<string>();
  const [choice, setChoice] = useState<string | null>(null);
  const epoch = useRef(0); const working = useRef(false); const autoVisit = useRef('');
  const camera = useRef<{cameraId: number; status: CameraPhase} | undefined>(undefined);
  const visit = useRef<string | undefined>(undefined);
  useEffect(() => { visit.current = visitId; }, [visitId]);

  const revoke = useCallback(async () => {
    ++epoch.current; working.current = false;
    try { await revokeLocation(); } catch { /* Retry pending deletion on the next visit. */ }
  }, []);

  useEffect(() => {
    let alive = true; setChoice(read(preferenceKey));
    void fetch('/api/analytics/config', {cache: 'no-store'}).then(r => r.json()).then(value => { if (alive) setEnabled(value.enabled === true); }).catch(() => {});
    const syncChoice = () => {
      const next = read(preferenceKey); setChoice(next);
      if (next !== 'granted') {++epoch.current; working.current = false;}
    };
    const storage = (event: StorageEvent) => {
      if (event.key === preferenceKey || event.key === null) syncChoice();
    };
    window.addEventListener(locationChangeEvent, syncChoice); window.addEventListener('storage', storage);
    if (read('pantau:location-delete-pending') === 'true') void revoke();
    return () => { alive = false; window.removeEventListener(locationChangeEvent, syncChoice); window.removeEventListener('storage', storage); };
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

  const share = useCallback(async (automatic = false) => {
    if (working.current || !enabled || !visit.current) return;
    if (!navigator.geolocation) { chooseLocation('unavailable'); return; }
    const version = ++epoch.current; working.current = true;
    const currentVisit = visit.current;
    autoVisit.current = currentVisit;
    try {
      // Only the browser asks for permission. Raw coordinates stay in this callback.
      const point = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject,
        {enableHighAccuracy: false, timeout: 10000, maximumAge: 0}));
      if (version !== epoch.current || automatic && read(preferenceKey) !== 'granted') return;
      // Persist the browser's decision even when the analytics server is unavailable.
      chooseLocation('granted');
      await queue;
      if (version !== epoch.current) return;
      const authorization = await locationRequest('POST', {action: 'consent'});
      if (version !== epoch.current) return;
      if (authorization.revision === undefined) throw new Error('Persetujuan belum tersimpan.');
      await locationRequest('POST', {action: 'location', revision: authorization.revision,
        lat: Math.round(point.coords.latitude*100)/100, lng: Math.round(point.coords.longitude*100)/100,
        accuracy: Math.max(800, point.coords.accuracy)});
      if (version !== epoch.current) return;
      write('pantau:location-visit', currentVisit);
    } catch (error) {
      if (version !== epoch.current) return;
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
      if (code === 1) {
        // Clear any location shared earlier, including a concurrent request from another tab.
        await revoke(); chooseLocation('denied');
      } else if (read(preferenceKey) !== 'granted') {
        chooseLocation('unavailable');
      }
    } finally { if (version === epoch.current) working.current = false; }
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

  return null;
}

export function PrivacyButton() {
  return <Link href="/privasi#lokasi" className="privacy-manage-button">Privasi & lokasi</Link>;
}

export function RevokeLocationButton() {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  const remove = async () => {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await revokeLocation(); setMessage('Persetujuan dicabut dan lokasi browser ini sudah dihapus.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Penghapusan belum berhasil. Coba lagi.'); }
    finally { setBusy(false); }
  };
  return <div><button type="button" className="privacy-manage-button" disabled={busy} onClick={() => void remove()}>{busy ? 'Menghapus…' : 'Cabut izin & hapus lokasi'}</button>{message && <p role="status">{message}</p>}</div>;
}
