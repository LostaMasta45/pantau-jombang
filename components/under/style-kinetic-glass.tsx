'use client';

import Link from 'next/link';
import {useCallback, useEffect, useState, type PointerEvent} from 'react';
import {AnimatePresence, m} from 'motion/react';
import {
  ArrowUpRight,
  Check,
  CloudRain,
  Copy,
  Heart,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {
  TIMELINE_STEPS,
  UNDER_FACTS,
  pad2,
  useCopyShare,
  useDowntimeClock,
  useLiveStatusProbe,
} from './under-data';

const SUPPORT_STORAGE_KEY = 'pantau-under-support-v1';

export function StyleKineticGlass() {
  const [tilt, setTilt] = useState({rx: 0, ry: 0});
  const [lensOpen, setLensOpen] = useState(false);
  const [activeStep, setActiveStep] = useState<string>('02');
  const [supported, setSupported] = useState(false);
  const [supportCount, setSupportCount] = useState(142);
  const [burstKey, setBurstKey] = useState(0);

  const downtime = useDowntimeClock();
  const {probe, runCheck} = useLiveStatusProbe();
  const {copied, copyShare} = useCopyShare();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SUPPORT_STORAGE_KEY);
      if (saved === '1') {
        setSupported(true);
        setSupportCount(143);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleHeroTilt = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({rx: -py * 8, ry: px * 10});
  }, []);

  const resetHeroTilt = useCallback(() => {
    setTilt({rx: 0, ry: 0});
  }, []);

  const handleSupportClick = useCallback(() => {
    setBurstKey(prev => prev + 1);
    if (!supported) {
      setSupported(true);
      setSupportCount(prev => prev + 1);
      try {
        window.localStorage.setItem(SUPPORT_STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
    }
  }, [supported]);

  const currentMilestone = TIMELINE_STEPS.find(item => item.step === activeStep) ?? TIMELINE_STEPS[1];

  return (
    <div className="under-glass">
      {/* Animated atmospheric mesh orbs */}
      <div className="under-glass-mesh" aria-hidden="true">
        <span className="under-orb under-orb-1" />
        <span className="under-orb under-orb-2" />
        <span className="under-orb under-orb-3" />
      </div>

      <div className="under-glass-shell">
        {/* Floating Header */}
        <header className="under-glass-header">
          <Link href="/" className="under-brand-link" aria-label="Pantau Jombang">
            <BrandLogo size="header" noTagline />
          </Link>

          <div className="under-glass-header-right">
            <span className="under-glass-status-pill">
              <span className="under-pulse-dot" />
              <span>Diblokir Diskominfo · 403</span>
            </span>
            <Link href="/cuaca" className="under-glass-nav-cta">
              <CloudRain size={15} />
              <span>Cuaca Jombang</span>
            </Link>
          </div>
        </header>

        {/* Interactive 3D Glass Hero Card */}
        <section
          className="under-glass-hero-wrap"
          onPointerMove={handleHeroTilt}
          onPointerLeave={resetHeroTilt}
        >
          <div
            className="under-glass-hero"
            style={{
              transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            <div className="under-glass-hero-content">
              <div className="under-glass-pill-row">
                <span className="under-glass-tag">
                  <Sparkles size={13} />
                  <span>100% Gratis · Tanpa Iklan · Untuk Warga</span>
                </span>
                <span className="under-glass-timer-pill">
                  {downtime.ready
                    ? `${pad2(downtime.days)}h ${pad2(downtime.hours)}j ${pad2(downtime.minutes)}m ${pad2(downtime.seconds)}d`
                    : 'Menghitung...'}
                </span>
              </div>

              <h1>
                Lensa Terhenti Sementara,
                <span>Niat Bantu Warga Tetap Menyala.</span>
              </h1>

              <p>
                Akses server Pantau Jombang ke sumber CCTV publik masih{' '}
                <strong>diblokir oleh Diskominfo Jombang (HTTP 403)</strong> sejak 15 Desember 2026.
                Padahal layanan ini gratis untuk masyarakat, sudah dibuka{' '}
                <strong>{UNDER_FACTS.views} kali</strong> oleh{' '}
                <strong>{UNDER_FACTS.visitors} warga Jombang</strong>, dan sudah dioptimalkan agar
                sangat ringan ke server sumber.
              </p>

              <div className="under-glass-cta-row">
                <button
                  type="button"
                  onClick={handleSupportClick}
                  className={`under-glass-heart-btn ${supported ? 'is-supported' : ''}`}
                >
                  <Heart size={16} fill={supported ? 'currentColor' : 'none'} />
                  <span>
                    {supported ? 'Terima Kasih Dukungannya!' : 'Saya Menanti CCTV Dibuka'}
                  </span>
                  <strong key={burstKey} className="under-glass-heart-count">
                    {supportCount}
                  </strong>
                </button>

                <button
                  type="button"
                  onClick={runCheck}
                  disabled={probe.state === 'checking'}
                  className="under-glass-secondary-btn"
                >
                  <RefreshCw size={15} className={probe.state === 'checking' ? 'spin' : ''} />
                  <span>{probe.state === 'checking' ? 'Mengecek...' : 'Cek Status Live'}</span>
                </button>

                <button type="button" onClick={copyShare} className="under-glass-ghost-btn">
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copied ? 'Tersalin' : 'Bagikan'}</span>
                </button>
              </div>

              {probe.state !== 'idle' && (
                <m.div
                  initial={{opacity: 0, y: 6}}
                  animate={{opacity: 1, y: 0}}
                  className={`under-glass-probe-banner is-${probe.state}`}
                >
                  <ShieldAlert size={15} />
                  <div>
                    <strong>{probe.headline}</strong>
                    <span>
                      {probe.detail}
                      {probe.checkedAt ? ` (${probe.checkedAt})` : ''}
                    </span>
                  </div>
                </m.div>
              )}
            </div>

            {/* Interactive Aperture Visual */}
            <div className="under-glass-visual">
              <button
                type="button"
                onClick={() => setLensOpen(prev => !prev)}
                onMouseEnter={() => setLensOpen(true)}
                onMouseLeave={() => setLensOpen(false)}
                className={`under-aperture-stage ${lensOpen ? 'is-inspected' : ''}`}
                aria-label="Inspeksi status lensa kamera"
              >
                <div className="under-aperture-orbit" aria-hidden="true" />
                <div className="under-aperture-ring">
                  <svg
                    viewBox="0 0 120 120"
                    className="under-aperture-svg"
                    aria-hidden="true"
                  >
                    <circle cx="60" cy="60" r="52" className="aperture-outer" />
                    <circle cx="60" cy="60" r="36" className="aperture-inner" />
                    <g className="aperture-blades">
                      <line x1="60" y1="14" x2="88" y2="48" />
                      <line x1="99" y1="36" x2="84" y2="78" />
                      <line x1="92" y1="84" x2="48" y2="92" />
                      <line x1="60" y1="106" x2="32" y2="72" />
                      <line x1="21" y1="84" x2="36" y2="42" />
                      <line x1="28" y1="36" x2="72" y2="28" />
                    </g>
                  </svg>
                  <div className="under-aperture-core">
                    <Lock size={22} />
                    <strong>403</strong>
                    <span>{lensOpen ? 'MENUNGGU WHITELIST' : 'TAP LENSA'}</span>
                  </div>
                </div>
              </button>

              <div className="under-glass-mini-stats">
                <div>
                  <strong>{UNDER_FACTS.views}</strong>
                  <span>Tayangan</span>
                </div>
                <div>
                  <strong>{UNDER_FACTS.visitors}</strong>
                  <span>Warga</span>
                </div>
                <div>
                  <strong>{UNDER_FACTS.cost}</strong>
                  <span>Gratis</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Timeline Section */}
        <section className="under-glass-timeline" aria-label="Kronologi pemblokiran">
          <div className="under-glass-timeline-head">
            <div>
              <span>KRONOLOGI TRANSPARAN</span>
              <h2>Apa yang sedang terjadi?</h2>
            </div>
            <Link href="/cuaca" className="under-glass-inline-link">
              <span>Tetap bisa pantau Cuaca Jombang 24 Jam</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="under-glass-steps" role="tablist" aria-label="Tahap kronologi">
            {TIMELINE_STEPS.map(item => {
              const active = item.step === activeStep;
              return (
                <button
                  key={item.step}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveStep(item.step)}
                  className={`under-glass-step is-${item.status} ${active ? 'is-active' : ''}`}
                >
                  <div className="under-glass-step-top">
                    <span className="under-glass-step-num">{item.step}</span>
                    <span className="under-glass-step-time">{item.time}</span>
                  </div>
                  <strong>{item.title}</strong>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            <m.div
              key={currentMilestone.step}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{duration: 0.2}}
              className={`under-glass-milestone-detail is-${currentMilestone.status}`}
            >
              <span className="under-glass-milestone-badge">
                TAHAP {currentMilestone.step} · {currentMilestone.time}
              </span>
              <p>{currentMilestone.detail}</p>
            </m.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
