'use client';

import {useLayoutEffect, useRef, useState} from 'react';
import {ArrowUpRight, RotateCcw} from 'lucide-react';
import {LazyMotion, domAnimation} from 'motion/react';
import {HomeLoadingScreen} from '@/components/home-loading-screen';
import {ThemeToggle} from '@/components/theme-toggle';
import './home-welcome.css';

const sessionKey = 'pantau:welcome:mosaic:v2';

export function HomeWelcome() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dismissRef = useRef<() => void>(() => {});
  const replayRef = useRef<() => void>(() => {});
  const [showing, setShowing] = useState(false);
  const [replay, setReplay] = useState(0);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    try { if (sessionStorage.getItem(sessionKey)) { performance.mark('pantau:home-ready'); return; } } catch { /* Optional session memory. */ }
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');

    const previousFocus = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    let replayTimer: ReturnType<typeof setTimeout> | undefined;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    let leaving = false;

    function clearTimers() {
      clearTimeout(replayTimer);
      clearTimeout(exitTimer);
    }
    function close() {
      if (finished) return;
      finished = true;
      clearTimers();
      try { sessionStorage.setItem(sessionKey, 'seen'); } catch { /* The page also works without storage. */ }
      dialog!.close();
      setShowing(false);
      document.documentElement.style.overflow = previousOverflow;
      performance.mark('pantau:home-ready');
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
    }
    function finish() {
      if (finished || leaving) return;
      leaving = true;
      clearTimers();
      dialog!.dataset.leaving = 'true';
      exitTimer = setTimeout(close, 240);
    }
    function start() {
      clearTimers();
      leaving = false;
      delete dialog!.dataset.leaving;
      // Give the selected introduction time to play on the first visit too.
      // Immediate entry and Escape remain available throughout.
      replayTimer = setTimeout(finish, preference.matches ? 1200 : 3200);
    }
    const onPreferenceChange = () => { if (preference.matches) close(); };
    dismissRef.current = close;
    replayRef.current = () => { if (!finished) { setReplay(value => value + 1); start(); } };
    delete dialog.dataset.leaving;
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    setShowing(true);
    start();
    preference.addEventListener('change', onPreferenceChange);

    return () => {
      clearTimers();
      preference.removeEventListener('change', onPreferenceChange);
      dismissRef.current = () => {};
      replayRef.current = () => {};
      if (!finished) {
        dialog.close();
        document.documentElement.style.overflow = previousOverflow;
        if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
      }
    };
  }, []);

  return <dialog ref={dialogRef} className="home-welcome" aria-label="Selamat datang di Pantau Jombang" onCancel={event => { event.preventDefault(); dismissRef.current(); }}>
    <div className="home-welcome-controls">
      <button type="button" className="home-welcome-enter" autoFocus onClick={() => dismissRef.current()}>Langsung masuk<ArrowUpRight size={16} aria-hidden="true" /></button>
      <div><button type="button" className="home-welcome-replay" onClick={() => replayRef.current()} aria-label="Putar ulang animasi pembuka"><RotateCcw size={15} aria-hidden="true" /><span>Putar ulang</span></button><ThemeToggle /></div>
    </div>
    {showing && <LazyMotion features={domAnimation} strict><HomeLoadingScreen key={replay} concept="mosaic" fullscreen preview={false} /></LazyMotion>}
  </dialog>;
}
