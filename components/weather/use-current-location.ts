'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {
  chooseDeviceFix,
  freshDeviceFix,
  readDeviceFix,
  LOCATION_REFRESH_MS,
  PRECISE_LOCATION_METERS,
  type LocationFix,
} from '@/lib/weather/device-location';
export {PRECISE_LOCATION_METERS, type LocationFix} from '@/lib/weather/device-location';

export type LocationPermission = 'unknown' | 'prompt' | 'granted' | 'denied';
export type LocationUiState = 'idle' | 'locating' | 'ready' | 'denied' | 'error';

export function useCurrentLocation(visible: boolean) {
  const [enabled, setEnabled] = useState(false);
  const [fix, setFix] = useState<LocationFix | null>(null);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const [permission, setPermission] = useState<LocationPermission>('unknown');
  const [clock, setClock] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const running = useRef(false);

  // Query browser geolocation permission passively when supported (graceful fallback for Safari iOS).
  useEffect(() => {
    let alive = true;
    let statusRef: PermissionStatus | null = null;
    const sync = (state: PermissionState) => {
      if (!alive) return;
      setPermission(state === 'granted' ? 'granted' : state === 'denied' ? 'denied' : 'prompt');
      if (state === 'granted') setDenied(false);
    };
    const query = navigator.permissions?.query;
    if (typeof query === 'function') {
      query
        .call(navigator.permissions, {name: 'geolocation'})
        .then(result => {
          if (!alive) return;
          statusRef = result;
          sync(result.state);
          result.onchange = () => sync(result.state);
        })
        .catch(() => {
          if (alive) setPermission('unknown');
        });
    }
    return () => {
      alive = false;
      if (statusRef) statusRef.onchange = null;
    };
  }, []);

  const stop = useCallback(() => {
    running.current = false;
    setEnabled(false);
    setFix(null);
    setError('');
    setDenied(false);
  }, []);

  const activate = useCallback(() => {
    if (running.current) {
      setError('');
      setDenied(false);
      setClock(Date.now());
      setAttempt(value => value + 1);
      return;
    }
    running.current = true;
    setFix(null);
    setError('');
    setDenied(false);
    setClock(Date.now());
    setEnabled(true);
  }, []);

  const toggle = useCallback(() => {
    if (running.current) {
      stop();
      return;
    }
    activate();
  }, [activate, stop]);

  const retry = useCallback(() => {
    setError('');
    setDenied(false);
    if (!running.current) {
      running.current = true;
      setEnabled(true);
    }
    setAttempt(value => value + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !visible) return;
    if (!window.isSecureContext || !navigator.geolocation) {
      setError('Fitur lokasi butuh koneksi aman (HTTPS) dan browser yang mendukung GPS.');
      running.current = false;
      setEnabled(false);
      return;
    }
    let alive = true;
    const tick = () => setClock(Date.now());
    tick();
    let lastReceivedAt = Date.now();
    let requesting = false;
    let id: number | undefined;

    const fail = (failure: GeolocationPositionError) => {
      if (!alive || !running.current) return;
      tick();
      if (failure.code === 1) {
        setDenied(true);
        setPermission('denied');
        setError('Izin lokasi belum diaktifkan. Aktifkan izin lokasi di pengaturan browser untuk cek posisimu otomatis.');
        running.current = false;
        setEnabled(false);
        setFix(null);
        return;
      }
      if (failure.code === 3) {
        setError('Sinyal lokasi belum merespons. Pastikan GPS / Lokasi Akurat di HP aktif lalu coba lagi.');
        return;
      }
      setError('Posisi perangkat belum terbaca. Aktifkan GPS dan koneksi internet, lalu coba lagi.');
    };

    const receive = (position: GeolocationPosition) => {
      if (!alive || !running.current) return;
      const now = Date.now();
      const incoming = readDeviceFix(position, now);
      if (!incoming) {
        setError('Menunggu posisi terbaru yang lebih akurat dari perangkat…');
        tick();
        return;
      }
      lastReceivedAt = now;
      setDenied(false);
      setPermission('granted');
      setFix(previous => chooseDeviceFix(previous, incoming, now));
      setError('');
      tick();
    };

    const refresh = () => {
      tick();
      if (!alive || !running.current || requesting || Date.now() - lastReceivedAt < LOCATION_REFRESH_MS) return;
      requesting = true;
      lastReceivedAt = Date.now();
      try {
        navigator.geolocation.getCurrentPosition(
          position => {
            requesting = false;
            receive(position);
          },
          failure => {
            requesting = false;
            fail(failure);
          },
          {enableHighAccuracy: true, maximumAge: 0, timeout: 30000},
        );
      } catch {
        requesting = false;
        setError('Lokasi belum dapat diperbarui. Periksa layanan lokasi perangkat.');
      }
    };

    const timer = setInterval(refresh, 5000);
    try {
      id = navigator.geolocation.watchPosition(receive, fail, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 45000,
      });
    } catch {
      setError('GPS belum bisa diaktifkan. Periksa izin lokasi pada browser.');
      running.current = false;
      setEnabled(false);
    }

    return () => {
      alive = false;
      clearInterval(timer);
      if (id !== undefined) navigator.geolocation.clearWatch(id);
    };
  }, [enabled, visible, attempt]);

  const fresh = visible && freshDeviceFix(fix, clock);
  const precise = fresh && !!fix && fix.accuracy <= PRECISE_LOCATION_METERS;
  const state: LocationUiState = denied
    ? 'denied'
    : error && !fix
      ? 'error'
      : enabled && fresh && fix
        ? 'ready'
        : enabled
          ? 'locating'
          : 'idle';

  return {enabled, fix, error, denied, permission, state, fresh, precise, activate, toggle, stop, retry};
}
