'use client';
import {useLayoutEffect, useSyncExternalStore} from 'react';
import {usePathname} from 'next/navigation';
type Key = 'map' | 'weather';
type Clock = {start: number; phase: 'loading' | 'leaving' | 'idle'; timers: ReturnType<typeof setTimeout>[]};
const clocks = new Map<Key, Clock>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());
const subscribe = (listener: () => void) => {listeners.add(listener); return () => {listeners.delete(listener);};};
export function ensureIntro(key: Key, exitMs: number) {
  if (clocks.has(key)) return;
  const clock: Clock = {start: performance.now(), phase: 'loading', timers: []};
  clocks.set(key, clock);
  clock.timers.push(setTimeout(() => {clock.phase = 'leaving'; notify();}, 2000 - exitMs));
  clock.timers.push(setTimeout(() => {clock.phase = 'idle'; performance.mark(`pantau:${key}-ready`); notify();}, 2000));
  notify();
}
export const introStart = (key: Key) => clocks.get(key)?.start ?? performance.now();
export function dismissIntro(key: Key) {
  const clock = clocks.get(key); if (!clock) return;
  clock.timers.forEach(clearTimeout); clock.phase = 'idle'; notify();
}
export function useIntroGate(key: Key, active: boolean, exitMs: number) {
  const phase = useSyncExternalStore(subscribe, () => clocks.get(key)?.phase || 'loading', () => 'loading');
  useLayoutEffect(() => {if (active) ensureIntro(key, exitMs);}, [key, active, exitMs]);
  return {visible: active && phase !== 'idle', leaving: phase === 'leaving', dismiss: () => dismissIntro(key)};
}
/** The same clock survives a route fallback handing over to the real page. */
export function IntroNavigationReset() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    for (const [key, clock] of clocks) if (!(key === 'map' ? ['/pantau','/baru'].includes(pathname) : pathname === '/cuaca')) {clock.timers.forEach(clearTimeout); clocks.delete(key);}
    notify();
  }, [pathname]);
  return null;
}
