'use client';

import {useLayoutEffect, useRef} from 'react';
import {usePathname} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import Link from 'next/link';
import './welcome-intro.css';

const sessionKey = 'pantau:welcome:v1';

/** A short brand introduction, independent of camera/network readiness. */
export function WelcomeIntro({preview = false, fullMotion = false, onReplay, onEnableMotion}: {
  preview?: boolean;
  fullMotion?: boolean;
  onReplay?: () => void;
  onEnableMotion?: () => void;
}) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissRef = useRef<() => void>(() => {});
  const seenRef = useRef(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // The preview is server-rendered, stays visible, and never uses the timed modal.
    if (preview || !dialog || seenRef.current || !['/', '/pantau', '/baru'].includes(pathname)) return;

    try {
      if (!preview && sessionStorage.getItem(sessionKey)) return;
    } catch { /* The introduction also works when browser storage is disabled. */ }

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;

    const close = () => {
      if (finished) return;
      finished = true;
      seenRef.current = true;
      try { if (!preview) sessionStorage.setItem(sessionKey, 'seen'); } catch { /* Optional persistence. */ }
      clearTimeout(autoTimer);
      clearTimeout(exitTimer);
      dialog.close();
      document.documentElement.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({preventScroll: true});
      }
    };

    delete dialog.dataset.leaving;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    // Keyboard/skip actions enter immediately; only the automatic exit fades.
    dismissRef.current = close;
    const autoTimer = setTimeout(() => {
      dialog.dataset.leaving = 'true';
      exitTimer = setTimeout(close, 240);
    }, 2400);
    const onPreferenceChange = () => { if (preference.matches) close(); };
    preference.addEventListener('change', onPreferenceChange);

    return () => {
      clearTimeout(autoTimer);
      clearTimeout(exitTimer);
      preference.removeEventListener('change', onPreferenceChange);
      dismissRef.current = () => {};
      if (!finished) {
        dialog.close();
        document.documentElement.style.overflow = previousOverflow;
      }
    };
  }, [pathname, preview]);

  return (
    <dialog
      ref={dialogRef}
      className="pantau-intro"
      open={preview || undefined}
      data-preview={preview ? 'true' : undefined}
      data-motion={fullMotion ? 'full' : undefined}
      aria-labelledby="pantau-intro-title"
      aria-describedby="pantau-intro-description"
      onCancel={event => { event.preventDefault(); dismissRef.current(); }}
    >
      <div className="pantau-intro-grid" aria-hidden="true" />
      <div className="pantau-intro-sweep" aria-hidden="true" />

      <div className="pantau-intro-top" aria-hidden="true">
        <span className="pantau-intro-location"><i />JOMBANG, JAWA TIMUR</span>
        <span className="pantau-intro-edition">SATU KOTA. BANYAK SUDUT.</span>
      </div>

      <div className="pantau-intro-center">
        <div className="pantau-intro-viewfinder" aria-hidden="true">
          <span className="pantau-intro-corner" />
          <span className="pantau-intro-corner" />
          <span className="pantau-intro-corner" />
          <span className="pantau-intro-corner" />
          <span className="pantau-intro-orbit" />
          <span className="pantau-intro-orbit pantau-intro-orbit-inner" />
          <div className="pantau-intro-camera">
            <svg viewBox="0 0 200 160" fill="none">
              <path d="M44 132h47m-23 0v-24l21-12" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="m37 45 18-16 101 26-13 52L42 81l-9-17 4-19Z" fill="#145F4C" stroke="#86C8A4" strokeWidth="2" strokeLinejoin="round" />
              <path d="m41 44 110 29 20-18L61 25 41 44Z" fill="#BCE0CB" />
              <path d="m151 73 20-18-13 51-15 1 8-34Z" fill="#1E7055" stroke="#86C8A4" strokeWidth="2" strokeLinejoin="round" />
              <path d="m50 63 38 10m-40-2 23 6" stroke="#86C8A4" strokeWidth="2" strokeLinecap="round" />
              <circle cx="125" cy="81" r="18" fill="#07120F" stroke="#BCE0CB" strokeWidth="2" />
              <circle cx="125" cy="81" r="11" fill="#1E7055" />
              <circle cx="125" cy="81" r="5" fill="#BCE0CB" />
              <circle cx="129" cy="77" r="2" fill="white" />
            </svg>
            <span className="pantau-intro-camera-led" />
          </div>
          <span className="pantau-intro-crosshair" />
          <span className="pantau-intro-target"><i /><i /><i /></span>
          <span className="pantau-intro-frame-label">DALAM PANDANGAN</span>
        </div>

        <div className="pantau-intro-wordmark" id="pantau-intro-title">
          <span>PANTAU<span className="pantau-intro-period">.</span></span>
          <span className="pantau-intro-city">JOMBANG</span>
        </div>
        <p id="pantau-intro-description" className="pantau-intro-tagline">Kotamu. Lebih dekat.</p>
      </div>

      <div className="pantau-intro-bottom">
        <div className="pantau-intro-loading" aria-hidden="true">
          <div className="pantau-intro-track"><span /></div>
          <div className="pantau-intro-status">
            <span>Membuka pandangan</span>
            <span>Mendekatkan kotamu</span>
            <span>Selamat datang.</span>
          </div>
        </div>
        {preview ? <div className="pantau-intro-preview-controls">
          {!fullMotion && <button type="button" className="pantau-intro-enable" onClick={onEnableMotion}>Aktifkan animasi penuh</button>}
          <button type="button" className="pantau-intro-skip" onClick={onReplay}>Ulangi animasi</button>
          <Link className="pantau-intro-skip" href="/">Buka beranda<ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div> : <button type="button" className="pantau-intro-skip" onClick={() => dismissRef.current()}>
          Langsung masuk<ArrowUpRight size={16} aria-hidden="true" />
        </button>}
      </div>
    </dialog>
  );
}
