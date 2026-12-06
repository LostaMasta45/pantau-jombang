'use client';
import {startTransition,useCallback,useEffect,useState} from 'react';
import type {Camera} from '@/lib/catalog';
import type {CameraHealth, PublicHealth} from '@/lib/camera-health';
export function useCameraHealth(_cameras: Camera[], active: boolean) {
  const [data,setData] = useState<PublicHealth | null>(null);
  const [error,setError] = useState('');
  const [playerFailed,setPlayerFailed] = useState<number | null>(null);
  const report = useCallback((id: number, status: CameraHealth['status']) => setPlayerFailed(status === 'unavailable' ? id : null), []);
  useEffect(() => {
    if (!active) return;
    let alive = true, busy = false, failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined, controller: AbortController | undefined;
    async function refresh() {
      if (!alive || busy || document.hidden) return;
      clearTimeout(timer); busy = true; controller = new AbortController();
      try {
        const response = await fetch('/api/camera-health', {signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])});
        if (!response.ok) throw new Error();
        const next = await response.json() as PublicHealth;
        if (alive) startTransition(() => {setData(next); setError('');});
        failures = 0;
      } catch {if (alive && !document.hidden) {failures++; setError('Status monitoring belum dapat diperbarui.'); setData(previous=>previous?{...previous,cameras:Object.fromEntries(Object.entries(previous.cameras).map(([id,value])=>[id,{...value,stale:true,freshness:'unverified'}]))}:previous);}}
      finally {busy = false; if (alive && !document.hidden) timer = setTimeout(refresh, Math.min(120000, 30000 * 2 ** failures));}
    }
    const visibility = () => {if (document.hidden) {clearTimeout(timer); controller?.abort();} else void refresh();};
    void refresh(); document.addEventListener('visibilitychange', visibility);
    return () => {alive = false; clearTimeout(timer); controller?.abort(); document.removeEventListener('visibilitychange', visibility);};
  }, [active]);
  return {health: data?.cameras || {}, source: data?.source, workerState: data?.workerState, updatedAt: data?.updatedAt, dataOrigin: data?.dataOrigin, error, playerFailed, report};
}
