'use client';

import {useEffect, useRef, useSyncExternalStore} from 'react';
import {animate} from 'motion/react';
import './camera-loading-art.css';

const motionQuery = '(prefers-reduced-motion: reduce)';
const readReducedMotion = () => window.matchMedia(motionQuery).matches;
const serverReducedMotion = () => false;
function subscribeReducedMotion(notify: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

export function useLoadingReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, readReducedMotion, serverReducedMotion);
}

/** Concept 01, shared by the motion lab and every live camera loading state. */
export function CameraLoadingArt({reduced, active = true}: {reduced: boolean; active?: boolean}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!active || !element) return;
    const controls: {stop: () => void}[] = [];
    const run = (selector: string, frames: {transform?: string[]; opacity?: number[]}, duration: number) => {
      const target = element.querySelector<HTMLElement>(selector);
      if (target) controls.push(animate(target, frames, {duration, repeat: Infinity, ease: [.77, 0, .175, 1]}));
    };
    if (!reduced) run('.loader-watch-swivel', {transform: ['rotate(-9deg)', 'rotate(10deg)', 'rotate(-9deg)']}, 4.8);
    run('.loader-watch-led', {opacity: [.5, 1, .5]}, reduced ? 4.8 : 2.4);
    run('.loader-watch-target', reduced ? {opacity: [.5, 1, .5]} : {transform: ['translateY(5px)', 'translateY(-7px)', 'translateY(5px)'], opacity: [.4, 1, .4]}, 4.8);
    return () => {
      controls.forEach(control => control.stop());
      element.querySelectorAll<HTMLElement>('.loader-watch-swivel, .loader-watch-led, .loader-watch-target').forEach(target => {
        target.style.removeProperty('transform');
        target.style.removeProperty('opacity');
      });
    };
  }, [active, reduced]);

  return <div ref={root} className="loader-watch" aria-hidden="true">
    <div className="loader-watch-orbit" /><div className="loader-watch-orbit loader-watch-orbit-inner" />
    <svg className="loader-watch-mount" viewBox="0 0 280 210" fill="none"><path d="M101 119v52m-25 0h51m-40 9h29" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /><path d="M101 147l27-24" stroke="currentColor" strokeWidth="8" strokeLinecap="round" /></svg>
    <div className="loader-watch-swivel">
      <div className="loader-watch-beam" />
      <svg viewBox="0 0 280 210" fill="none">
        <path d="M47 64 70 43 193 73 180 127 56 97 45 80Z" fill="var(--primary)" stroke="var(--theme-green-ink)" strokeWidth="2" strokeLinejoin="round" />
        <path d="m47 64 130 32 29-25L77 39 47 64Z" fill="var(--theme-green-border)" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />
        <path d="m177 96 29-25-14 54-12 2-3-31Z" fill="var(--theme-green-ink)" />
        <path d="m64 81 41 10m-39-2 25 6" stroke="var(--primary-foreground)" strokeWidth="2" strokeLinecap="round" opacity=".6" />
        <ellipse cx="162" cy="102" rx="20" ry="22" transform="rotate(14 162 102)" fill="var(--background)" stroke="var(--theme-gold)" strokeWidth="3" />
        <ellipse cx="162" cy="102" rx="12" ry="14" fill="var(--primary)" />
        <circle cx="162" cy="102" r="6" fill="var(--theme-green-border)" /><circle cx="166" cy="97" r="3" fill="var(--surface)" />
      </svg>
      <div className="loader-watch-led" />
    </div>
    <div className="loader-watch-target"><span /><i /><span /></div>
    <span className="loader-watch-label">SUDUT KOTA / 01</span>
  </div>;
}
