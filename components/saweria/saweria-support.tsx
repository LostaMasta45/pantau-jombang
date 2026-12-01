'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, LazyMotion, m} from 'motion/react';
import {ArrowUpRight, Coffee, X} from 'lucide-react';
import type {PublicSaweriaSummary} from '@/lib/saweria/store';
import './saweria-support.css';

export const SAWERIA_URL = 'https://saweria.co/pantaujombang';
export const SAWERIA_STORAGE_KEY = 'pantau-jombang-saweria-snooze-until';

const SNOOZE_AUTO_PEEK_MS = 24 * 60 * 60 * 1000; // 24 hours after auto-peek (never nags twice in a day)
const SNOOZE_DISMISS_MS = 7 * 24 * 60 * 60 * 1000; // 7 days after explicit dismiss
const SNOOZE_SUPPORT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days after clicking Saweria
const SUPPORTERS_REFRESH_MS = 45_000;
const MOBILE_QUERY = '(max-width: 899px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const loadMotionFeatures = () =>
  import('@/components/explorer-motion-features').then(mod => mod.default);

const COPY = {
  kicker: 'PANTAU JOMBANG · INDEPENDEN',
  headline: 'Jaga CCTV & pantau hujan Jombang tetap nyala 24 jam.',
  body: 'Gratis tanpa iklan untuk warga. Traktir kopi seikhlasnya lewat QRIS, GoPay, OVO, atau DANA — tanpa perlu akun.',
  cta: 'Traktir di Saweria',
  pillText: 'Traktir Kopi',
  dismiss: 'Nanti',
} as const;

export type SaweriaSupportStatus = {
  open: boolean;
  pillVisible: boolean;
  snoozeUntil: number | null;
  isMobile: boolean;
  autoOpened: boolean;
  lastAction?: 'dismissed' | 'supported' | 'auto-opened' | 'auto-folded' | 'manual-opened';
};

export type SaweriaSupportProps = {
  /** Delay before corner pill glides in (ms). Default: 8000ms */
  pillDelayMs?: number;
  /** Active time before gentle corner peek opens once per cooldown (ms). Default: 35000ms */
  autoOpenDelayMs?: number;
  /** How long an auto-opened card stays visible before softly folding back (ms). Default: 14000ms */
  autoFoldDelayMs?: number;
  /** External hide flag (e.g. camera detail open, fullscreen, or weather sheet expanded) */
  suppressed?: boolean;
  /** Storage key override (useful for isolated simulation) */
  storageKey?: string;
  /** Optional summary override for live simulation (/cobasaweria) */
  mockSummary?: PublicSaweriaSummary | null;
  /** Optional callback for simulation/debug feedback */
  onStatusChange?: (status: SaweriaSupportStatus) => void;
};

function readSnoozeUntil(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= Date.now()) {
      localStorage.removeItem(key);
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

function writeSnoozeUntil(key: string, durationMs: number): number {
  const until = Date.now() + durationMs;
  try {
    const existing = readSnoozeUntil(key);
    const next = existing && existing > until ? existing : until;
    localStorage.setItem(key, String(next));
    return next;
  } catch {
    // Storage unavailable in private mode; continue gracefully in memory.
  }
  return until;
}

function isInteractiveOverlayActive(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.fullscreenElement) return true;
  if (document.querySelector('.explorer-app[data-panel="open"]')) return true;
  if (document.querySelector('.explorer-app[data-fullscreen="true"]')) return true;
  if (document.querySelector('.weather-player[data-presentation="focus"]')) return true;
  if (document.querySelector('.radar-summary-dialog')) return true;
  if (
    document.querySelector(
      '.wx-app[data-sheet-position="half"], .wx-app[data-sheet-position="expanded"]',
    )
  ) {
    return true;
  }
  return false;
}

function formatRecentSupporterLine(summary: PublicSaweriaSummary | null): string | null {
  if (!summary || summary.recentSupporters.length === 0) return null;
  const names = summary.recentSupporters.slice(0, 2).map(item => item.name);
  const extra = Math.max(0, summary.totalCount - names.length);
  if (names.length === 1) {
    return extra > 0
      ? `Didukung ${names[0]} & ${extra} warga lainnya`
      : `Terima kasih ${names[0]} atas dukungannya`;
  }
  return extra > 0
    ? `Didukung ${names[0]}, ${names[1]} & ${extra} lainnya`
    : `Terima kasih ${names[0]} & ${names[1]}`;
}

export function SaweriaSupport({
  pillDelayMs = 8_000,
  autoOpenDelayMs = 35_000,
  autoFoldDelayMs = 14_000,
  suppressed = false,
  storageKey = SAWERIA_STORAGE_KEY,
  mockSummary,
  onStatusChange,
}: SaweriaSupportProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pillVisible, setPillVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const [autoOpened, setAutoOpened] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);
  const [domSuppressed, setDomSuppressed] = useState(false);
  const [snoozeUntil, setSnoozeUntil] = useState<number | null>(null);
  const [liveSummary, setLiveSummary] = useState<PublicSaweriaSummary | null>(null);
  const [lastAction, setLastAction] = useState<SaweriaSupportStatus['lastAction']>(undefined);
  const lastFetchAtRef = useRef(0);
  const autoShownThisMountRef = useRef(false);

  const hidden = suppressed || domSuppressed;
  const summary = mockSummary !== undefined ? mockSummary : liveSummary;
  const pageUrl = summary?.pageUrl || SAWERIA_URL;
  const supporterLine = formatRecentSupporterLine(summary);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const rmq = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = () => {
      setIsMobile(mq.matches);
      setReducedMotion(rmq.matches);
    };
    update();
    mq.addEventListener('change', update);
    rmq.addEventListener('change', update);
    return () => {
      mq.removeEventListener('change', update);
      rmq.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    setSnoozeUntil(readSnoozeUntil(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const check = () => setDomSuppressed(isInteractiveOverlayActive());
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ['data-panel', 'data-fullscreen', 'data-sheet-position', 'data-presentation'],
    });
    document.addEventListener('fullscreenchange', check);
    return () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', check);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setPillVisible(true), pillDelayMs);
    return () => window.clearTimeout(timer);
  }, [pillDelayMs]);

  useEffect(() => {
    if (autoShownThisMountRef.current) return;
    if (snoozeUntil && snoozeUntil > Date.now()) return;
    if (open) return;

    const timer = window.setTimeout(() => {
      if (autoShownThisMountRef.current) return;
      if (readSnoozeUntil(storageKey)) return;
      if (document.visibilityState !== 'visible') return;
      if (suppressed || isInteractiveOverlayActive()) return;
      autoShownThisMountRef.current = true;
      const softUntil = writeSnoozeUntil(storageKey, SNOOZE_AUTO_PEEK_MS);
      setSnoozeUntil(softUntil);
      setPillVisible(true);
      setOpen(true);
      setAutoOpened(true);
      setLastAction('auto-opened');
    }, autoOpenDelayMs);

    return () => window.clearTimeout(timer);
  }, [autoOpenDelayMs, open, snoozeUntil, storageKey, suppressed]);

  useEffect(() => {
    if (!open || !autoOpened || cardHovered || autoFoldDelayMs <= 0) return;

    const timer = window.setTimeout(() => {
      setOpen(false);
      setAutoOpened(false);
      setLastAction('auto-folded');
    }, autoFoldDelayMs);

    return () => window.clearTimeout(timer);
  }, [open, autoOpened, cardHovered, autoFoldDelayMs]);

  useEffect(() => {
    if (mockSummary !== undefined) return;
    if (!pillVisible && !open) return;

    const now = Date.now();
    if (now - lastFetchAtRef.current < SUPPORTERS_REFRESH_MS) return;

    const controller = new AbortController();
    lastFetchAtRef.current = now;

    fetch('/api/saweria/supporters', {
      signal: controller.signal,
      headers: {Accept: 'application/json'},
    })
      .then(res => (res.ok ? (res.json() as Promise<PublicSaweriaSummary>) : null))
      .then(data => {
        if (data && Array.isArray(data.recentSupporters)) {
          setLiveSummary(data);
        }
      })
      .catch(() => {
        // Silent fallback
      });

    return () => controller.abort();
  }, [mockSummary, open, pillVisible]);

  useEffect(() => {
    onStatusChange?.({open, pillVisible, snoozeUntil, isMobile, autoOpened, lastAction});
  }, [open, pillVisible, snoozeUntil, isMobile, autoOpened, lastAction, onStatusChange]);

  const handleDismiss = useCallback(() => {
    setOpen(false);
    setAutoOpened(false);
    const until = writeSnoozeUntil(storageKey, SNOOZE_DISMISS_MS);
    setSnoozeUntil(until);
    setLastAction('dismissed');
  }, [storageKey]);

  const handleSupportClick = useCallback(() => {
    const until = writeSnoozeUntil(storageKey, SNOOZE_SUPPORT_MS);
    setSnoozeUntil(until);
    setOpen(false);
    setAutoOpened(false);
    setLastAction('supported');
  }, [storageKey]);

  const handleTogglePill = useCallback(() => {
    setOpen(prev => {
      const next = !prev;
      setAutoOpened(false);
      if (next) setLastAction('manual-opened');
      return next;
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleDismiss]);

  const springTransition = reducedMotion
    ? {duration: 0.14}
    : {type: 'spring' as const, stiffness: 380, damping: 30, mass: 0.82};

  const pillSpring = reducedMotion
    ? {duration: 0.14}
    : {type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.78};

  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <AnimatePresence>
        {!hidden && pillVisible && (
          <m.div
            key="saweria-dock"
            className="sw-anchor"
            data-mobile={isMobile || undefined}
            initial={reducedMotion ? {opacity: 0} : {opacity: 0, y: 18, scale: 0.94}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={reducedMotion ? {opacity: 0} : {opacity: 0, y: 14, scale: 0.94}}
            transition={pillSpring}
          >
            <AnimatePresence>
              {open && (
                <m.section
                  key="saweria-card"
                  className="sw-card"
                  role="dialog"
                  aria-modal="false"
                  aria-labelledby="sw-card-title"
                  initial={
                    reducedMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: 14, scale: 0.94, filter: 'blur(4px)'}
                  }
                  animate={{opacity: 1, y: 0, scale: 1, filter: 'blur(0px)'}}
                  exit={
                    reducedMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: 10, scale: 0.96, filter: 'blur(3px)'}
                  }
                  transition={springTransition}
                  onMouseEnter={() => setCardHovered(true)}
                  onMouseLeave={() => setCardHovered(false)}
                  onFocusCapture={() => setCardHovered(true)}
                  onBlurCapture={() => setCardHovered(false)}
                >
                  {autoOpened && autoFoldDelayMs > 0 && (
                    <div className="sw-timer-track" aria-hidden="true">
                      <span
                        className="sw-timer-fill"
                        data-paused={cardHovered || undefined}
                        style={{animationDuration: `${autoFoldDelayMs}ms`}}
                      />
                    </div>
                  )}

                  <div className="sw-card-top">
                    <span className="sw-kicker">
                      <span className="sw-ijo-abang" aria-hidden="true">
                        <i />
                        <i />
                      </span>
                      {COPY.kicker}
                    </span>
                    <button
                      type="button"
                      className="sw-close"
                      aria-label="Tutup kartu dukungan"
                      onClick={handleDismiss}
                    >
                      <X size={14} strokeWidth={2.2} />
                    </button>
                  </div>

                  <m.h2
                    id="sw-card-title"
                    className="sw-title"
                    initial={reducedMotion ? false : {opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.22, delay: 0.04}}
                  >
                    {COPY.headline}
                  </m.h2>

                  <m.p
                    className="sw-desc"
                    initial={reducedMotion ? false : {opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.22, delay: 0.08}}
                  >
                    {COPY.body}
                  </m.p>

                  {supporterLine && (
                    <m.p
                      className="sw-supporter-note"
                      initial={reducedMotion ? false : {opacity: 0, y: 4}}
                      animate={{opacity: 1, y: 0}}
                      transition={{duration: 0.2, delay: 0.11}}
                    >
                      <span className="sw-live-dot" aria-hidden="true" />
                      <span>{supporterLine}</span>
                    </m.p>
                  )}

                  <m.div
                    className="sw-actions"
                    initial={reducedMotion ? false : {opacity: 0, y: 6}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.22, delay: 0.12}}
                  >
                    <m.a
                      href={pageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sw-cta"
                      whileHover={reducedMotion ? undefined : {y: -1}}
                      whileTap={reducedMotion ? undefined : {scale: 0.98}}
                      onClick={handleSupportClick}
                    >
                      <Coffee size={15} strokeWidth={2.2} aria-hidden="true" />
                      <span>{COPY.cta}</span>
                      <ArrowUpRight size={15} strokeWidth={2.1} aria-hidden="true" />
                    </m.a>
                    <button type="button" className="sw-later" onClick={handleDismiss}>
                      {COPY.dismiss}
                    </button>
                  </m.div>
                </m.section>
              )}
            </AnimatePresence>

            <m.button
              type="button"
              className="sw-pill"
              data-open={open || undefined}
              aria-expanded={open}
              aria-label={open ? 'Tutup dukungan Saweria' : 'Dukung Pantau Jombang di Saweria'}
              whileHover={reducedMotion ? undefined : {y: -2}}
              whileTap={reducedMotion ? undefined : {scale: 0.96}}
              transition={pillSpring}
              onClick={handleTogglePill}
            >
              <span className="sw-pill-icon" aria-hidden="true">
                <AnimatePresence mode="wait" initial={false}>
                  {open ? (
                    <m.span
                      key="close"
                      className="sw-icon-slot"
                      initial={reducedMotion ? false : {rotate: -90, opacity: 0, scale: 0.7}}
                      animate={{rotate: 0, opacity: 1, scale: 1}}
                      exit={reducedMotion ? undefined : {rotate: 90, opacity: 0, scale: 0.7}}
                      transition={{duration: 0.16}}
                    >
                      <X size={14} strokeWidth={2.3} />
                    </m.span>
                  ) : (
                    <m.span
                      key="coffee"
                      className="sw-icon-slot"
                      initial={reducedMotion ? false : {rotate: 90, opacity: 0, scale: 0.7}}
                      animate={{rotate: 0, opacity: 1, scale: 1}}
                      exit={reducedMotion ? undefined : {rotate: -90, opacity: 0, scale: 0.7}}
                      transition={{duration: 0.16}}
                    >
                      <Coffee size={14} strokeWidth={2.2} />
                    </m.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="sw-pill-label">{open ? 'Tutup' : COPY.pillText}</span>
            </m.button>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
