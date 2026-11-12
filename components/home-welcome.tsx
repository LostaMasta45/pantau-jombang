'use client';

import {useLayoutEffect, useRef, useState} from 'react';
import {LazyMotion, domAnimation} from 'motion/react';
import {HomeLoadingScreen} from '@/components/home-loading-screen';
import {useClientNavigation} from '@/components/mobile-nav';
import './home-welcome.css';

const progressStepMs = 60;
const completionHoldMs = 400;
const exitDurationMs = 240;

export function HomeWelcome() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const internalNavigation=useClientNavigation();
  // Keep the introduction on direct visits/refreshes, without interrupting app navigation.
  const [showing, setShowing] = useState(!internalNavigation);
  const [progress, setProgress] = useState(1);

  useLayoutEffect(() => {
    if(internalNavigation)return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.documentElement.style.overflow;
    let progressTimer: ReturnType<typeof setInterval> | undefined;
    let completionTimer: ReturnType<typeof setTimeout> | undefined;
    let exitTimer: ReturnType<typeof setTimeout> | undefined;
    let finished = false;
    let pageReady = document.readyState === 'complete';
    let currentProgress = 1;

    function clearTimers() {
      clearInterval(progressTimer);
      clearTimeout(completionTimer);
      clearTimeout(exitTimer);
    }
    function close() {
      if (finished) return;
      finished = true;
      clearTimers();
      dialog!.close();
      setShowing(false);
      document.documentElement.style.overflow = previousOverflow;
      performance.mark('pantau:home-ready');
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
    }
    const onLoad = () => { pageReady = true; };
    window.addEventListener('load', onLoad, {once: true});

    // Already visible through `open` in the server HTML. Upgrade to a modal
    // synchronously to keep the homepage inert throughout the introduction.
    delete dialog.dataset.leaving;
    dialog.removeAttribute('open');
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    setProgress(1);
    progressTimer = setInterval(() => {
      // Introductory progress, rather than a percentage of network bytes.
      // Keep every number readable and wait for page load before completing.
      const limit = pageReady ? 100 : 94;
      if (currentProgress >= limit) return;
      currentProgress += 1;
      setProgress(currentProgress);
      if (currentProgress === 100) {
        clearInterval(progressTimer);
        completionTimer = setTimeout(() => {
          dialog.dataset.leaving = 'true';
          exitTimer = setTimeout(close, exitDurationMs);
        }, completionHoldMs);
      }
    }, progressStepMs);

    return () => {
      clearTimers();
      window.removeEventListener('load', onLoad);
      if (!finished) {
        dialog.close();
        document.documentElement.style.overflow = previousOverflow;
        if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({preventScroll: true});
      }
    };
  }, [internalNavigation]);

  if (!showing||internalNavigation) return null;

  return <dialog open ref={dialogRef} className="home-welcome" tabIndex={-1} aria-modal="true" aria-label="Menyiapkan Pantau Jombang" onCancel={event => event.preventDefault()}>
    <LazyMotion features={domAnimation} strict><HomeLoadingScreen concept="mosaic" fullscreen preview={false} progress={progress} /></LazyMotion>
    <noscript><style>{'.home-welcome { display: none !important; }'}</style></noscript>
  </dialog>;
}
