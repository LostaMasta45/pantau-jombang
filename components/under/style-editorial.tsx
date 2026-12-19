'use client';

import Link from 'next/link';
import {useState} from 'react';
import {AnimatePresence, m} from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Check,
  CloudRain,
  Copy,
  ExternalLink,
  Eye,
  HeartHandshake,
  RefreshCw,
  Server,
  Share2,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {UnderLottie} from './under-lottie';
import {
  TRANSPARENCY_TABS,
  UNDER_FACTS,
  pad2,
  useCopyShare,
  useDowntimeClock,
  useLiveStatusProbe,
} from './under-data';

const EASE_SILK = [0.22, 1, 0.36, 1] as const;

const MOBILE_TABS = [
  {
    id: 'why' as const,
    label: 'Kenapa?',
    title: 'Jujur, kami ikut sedih CCTV terhenti.',
    summary:
      'Sejak 15 Des sore akses kami masih diblokir Diskominfo Jombang (403), padahal banyak warga mengandalkannya tiap hari untuk cek jalan & hujan.',
    chips: ['Tertahan di akses 403', 'Tetap menunggu dengan sabar'],
  },
  {
    id: 'free' as const,
    label: 'Niat Kami',
    title: 'Dibuat tulus 100% gratis, tanpa iklan.',
    summary:
      'Tidak ada bayaran dan biaya server kami tanggung sendiri demi bantu warga Jombang. Rasanya sayang sekali inisiatif gratis ini harus berhenti sementara.',
    chips: ['59.000+ kali dipakai warga', 'Rp 0 · Tanpa iklan'],
  },
  {
    id: 'light' as const,
    label: 'Harapan',
    title: 'Semoga pintu akses segera dibukakan.',
    summary:
      'Sistem sudah kami buat super ringan (100 penonton = cuma 1 koneksi) agar tidak membebani Diskominfo. Mohon doanya supaya segera menyala lagi.',
    chips: ['Sudah hemat server', 'Mohon doanya ya warga'],
  },
] as const;

export function StyleEditorial() {
  const [activeTab, setActiveTab] = useState<(typeof TRANSPARENCY_TABS)[number]['id']>('why');
  const downtime = useDowntimeClock();
  const {probe, runCheck} = useLiveStatusProbe();
  const {copied, copyShare} = useCopyShare();

  const currentDesktopTab =
    TRANSPARENCY_TABS.find(tab => tab.id === activeTab) ?? TRANSPARENCY_TABS[0];
  const currentMobileTab = MOBILE_TABS.find(tab => tab.id === activeTab) ?? MOBILE_TABS[0];

  return (
    <div className="under-editorial">
      <div className="under-editorial-bg" aria-hidden="true" />
      <div className="under-editorial-grain" aria-hidden="true" />

      {/* =====================================================================
          DESKTOP VIEW (>= 900px) — Editorial Heritage + Smooth 60fps Motion
         ===================================================================== */}
      <div className="under-editorial-desktop">
        <div className="under-editorial-shell">
          <m.header
            initial={{opacity: 0, y: -10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, ease: EASE_SILK}}
            className="under-editorial-header"
          >
            <Link href="/" className="under-brand-link" aria-label="Pantau Jombang">
              <BrandLogo size="header" noTagline />
            </Link>

            <div className="under-editorial-meta">
              <span className="under-ed-pill-danger">
                <span className="under-pulse-dot" />
                <span>AKSES CCTV TERBLOKIR · 403</span>
              </span>
              <Link href="/cuaca" className="under-ed-weather-link">
                <CloudRain size={15} />
                <span>Cuaca Tetap Aktif</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </m.header>

          {/* Hero Editorial Broadsheet with 60fps Custom CCTV Maintenance Scene */}
          <m.section
            initial={{opacity: 0, y: 14}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.5, delay: 0.06, ease: EASE_SILK}}
            className="under-editorial-hero"
          >
            <div className="under-ed-hero-grid">
              <div className="under-ed-hero-copy">
                <div className="under-ed-kicker-row">
                  <span className="under-ed-kicker">PENGUMUMAN LAYANAN · PANTAU JOMBANG</span>
                  <span className="under-ed-date">Sejak {UNDER_FACTS.blockedSinceLabel}</span>
                </div>

                <h1 className="under-ed-title">
                  Tayangan CCTV sementara terhenti karena{' '}
                  <span className="under-ed-highlight">masih diblokir Diskominfo Jombang</span>.
                </h1>

                <p className="under-ed-lead">
                  Mohon maaf atas ketidaknyamanannya. Pantau Jombang dibangun secara mandiri dan{' '}
                  <strong>100% gratis tanpa iklan maupun pungutan biaya</strong> untuk membantu warga
                  memantau lalu lintas Jombang.{' '}
                  <strong>
                    Layanan CCTV akan kembali normal secara otomatis setelah blokiran dibuka
                  </strong>{' '}
                  oleh pihak Diskominfo Kabupaten Jombang.
                </p>

                <div className="under-ed-hero-actions">
                  <div className="under-ed-hero-actions-row">
                    <a
                      href={UNDER_FACTS.upstreamUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="under-ed-official-btn"
                    >
                      <ExternalLink size={15} aria-hidden="true" />
                      <span>Buka CCTV Resmi Diskominfo</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </a>
                    <Link href="/cuaca" className="under-ed-hero-weather-btn">
                      <CloudRain size={15} aria-hidden="true" />
                      <span>Pantau Cuaca Jombang</span>
                    </Link>
                  </div>
                  <p className="under-ed-hero-actions-note">
                    Alternatif sementara dibuka di tab baru ({UNDER_FACTS.upstreamHost}) · Pantau
                    Jombang otomatis pulih saat akses dibuka.
                  </p>
                </div>
              </div>

              <div className="under-ed-hero-art">
                <div className="under-ed-lottie-stage">
                  <UnderLottie size="desktop" />
                  <div className="under-ed-lottie-chip">
                    <span className="under-pulse-dot" />
                    <span>Akan Kembali Setelah Blokiran Dibuka</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Downtime Ribbon */}
            <div className="under-ed-downtime" role="status" aria-live="polite">
              <div className="under-ed-downtime-label">
                <ShieldAlert size={16} />
                <span>Durasi Pemblokiran Sumber ({UNDER_FACTS.httpCode})</span>
              </div>
              <div className="under-ed-clock" aria-label="Durasi pemblokiran">
                <div>
                  <strong>{downtime.ready ? pad2(downtime.days) : '--'}</strong>
                  <span>Hari</span>
                </div>
                <em>:</em>
                <div>
                  <strong>{downtime.ready ? pad2(downtime.hours) : '--'}</strong>
                  <span>Jam</span>
                </div>
                <em>:</em>
                <div>
                  <strong>{downtime.ready ? pad2(downtime.minutes) : '--'}</strong>
                  <span>Menit</span>
                </div>
                <em>:</em>
                <div>
                  <strong>{downtime.ready ? pad2(downtime.seconds) : '--'}</strong>
                  <span>Detik</span>
                </div>
              </div>
            </div>
          </m.section>

          {/* Impact Stat Strip */}
          <m.section
            initial={{opacity: 0, y: 14}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.5, delay: 0.12, ease: EASE_SILK}}
            className="under-ed-stats"
            aria-label="Dampak Pantau Jombang"
          >
            <article className="under-ed-stat-card">
              <div className="under-ed-stat-icon">
                <Eye size={18} />
              </div>
              <strong>{UNDER_FACTS.views}</strong>
              <span>Kali Dibuka Warga</span>
            </article>
            <article className="under-ed-stat-card">
              <div className="under-ed-stat-icon">
                <Users size={18} />
              </div>
              <strong>{UNDER_FACTS.visitors}</strong>
              <span>Pengunjung Unik Jombang</span>
            </article>
            <article className="under-ed-stat-card is-accent">
              <div className="under-ed-stat-icon">
                <HeartHandshake size={18} />
              </div>
              <strong>{UNDER_FACTS.cost}</strong>
              <span>100% Gratis &amp; Tanpa Iklan</span>
            </article>
            <article className="under-ed-stat-card">
              <div className="under-ed-stat-icon">
                <Server size={18} />
              </div>
              <strong>1 Koneksi</strong>
              <span>Stream Sharing Hemat Server</span>
            </article>
          </m.section>

          {/* Interactive 2-Column Grid */}
          <m.section
            initial={{opacity: 0, y: 14}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.5, delay: 0.18, ease: EASE_SILK}}
            className="under-ed-grid"
          >
            <div className="under-ed-panel">
              <div className="under-ed-tabs" role="tablist" aria-label="Informasi transparansi">
                {TRANSPARENCY_TABS.map(tab => {
                  const selected = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`under-ed-tab ${selected ? 'is-active' : ''}`}
                    >
                      {selected && (
                        <m.span
                          layoutId="ed-tab-pill-desktop"
                          className="under-ed-tab-bg"
                          transition={{type: 'spring', stiffness: 420, damping: 34}}
                        />
                      )}
                      <span className="under-ed-tab-label">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <m.div
                  key={currentDesktopTab.id}
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.22, ease: EASE_SILK}}
                  className="under-ed-tab-body"
                >
                  <span className="under-ed-badge">{currentDesktopTab.badge}</span>
                  <h2>{currentDesktopTab.title}</h2>
                  <p>{currentDesktopTab.body}</p>
                  <ul className="under-ed-points">
                    {currentDesktopTab.points.map(point => (
                      <li key={point}>
                        <Sparkles size={14} />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </m.div>
              </AnimatePresence>
            </div>

            <aside className="under-ed-side">
              <div className={`under-ed-probe-card is-${probe.state}`}>
                <div className="under-ed-probe-top">
                  <span className="under-ed-probe-label">
                    <Activity size={15} />
                    <span>Cek Status Langsung</span>
                  </span>
                  {probe.checkedAt && (
                    <span className="under-ed-probe-time">
                      {probe.checkedAt} · {probe.latencyMs}ms
                    </span>
                  )}
                </div>

                <h3>{probe.headline}</h3>
                <p>{probe.detail}</p>

                <div className="under-ed-probe-actions">
                  <button
                    type="button"
                    onClick={runCheck}
                    disabled={probe.state === 'checking'}
                    className="under-ed-btn-primary"
                  >
                    <RefreshCw size={15} className={probe.state === 'checking' ? 'spin' : ''} />
                    <span>{probe.state === 'checking' ? 'Memeriksa...' : 'Cek Ulang Akses'}</span>
                  </button>

                  {probe.state === 'recovered' ? (
                    <Link href="/pantau" className="under-ed-btn-secondary">
                      <span>Buka Peta CCTV</span>
                      <ArrowUpRight size={15} />
                    </Link>
                  ) : (
                    <Link href="/cuaca" className="under-ed-btn-secondary">
                      <CloudRain size={15} />
                      <span>Pantau Cuaca</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="under-ed-share-card">
                <div className="under-ed-share-head">
                  <Share2 size={16} />
                  <strong>Bantu Kabarkan ke Warga Lain</strong>
                </div>
                <p>
                  Agar warga tahu layanan ini gratis dan hanya sedang menunggu pembukaan blokir dari
                  Diskominfo Jombang.
                </p>
                <div className="under-ed-share-actions">
                  <button type="button" onClick={copyShare} className="under-ed-btn-outline">
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copied ? 'Pesan Tersalin!' : 'Salin Info Singkat'}</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(UNDER_FACTS.shareText)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="under-ed-btn-outline"
                  >
                    <span>Bagikan via WA</span>
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>
            </aside>
          </m.section>

          <footer className="under-ed-footer">
            <span>Pantau Jombang · Inisiatif Independen &amp; Gratis untuk Warga Jombang</span>
            <a
              href={UNDER_FACTS.upstreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="under-ed-footer-link"
            >
              <span>Sumber CCTV Publik: Diskominfo Kabupaten Jombang</span>
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </footer>
        </div>
      </div>

      {/* =====================================================================
          NATIVE MOBILE VIEW (<= 899px) — Ringkas, Rapi, 60fps & Zero Overlap
         ===================================================================== */}
      <div className="under-native-mobile">
        <header className="unm-topbar">
          <Link href="/" className="under-brand-link" aria-label="Pantau Jombang">
            <BrandLogo size="compact" noTagline />
          </Link>
          <span className="unm-status-chip">
            <span className="under-pulse-dot" />
            <span>HTTP 403</span>
          </span>
        </header>

        <div className="unm-body">
          {/* Clean Centered Native Hero */}
          <m.section
            initial={{opacity: 0, y: 12}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.42, ease: EASE_SILK}}
            className="unm-hero-card"
          >
            <div className="unm-scene-stage">
              <UnderLottie size="mobile" />
            </div>

            <div className="unm-hero-text">
              <span className="unm-eyebrow">100% GRATIS · TANPA IKLAN</span>
              <h1 className="unm-title">
                CCTV Masih Diblokir <span>Diskominfo Jombang</span>
              </h1>
              <p className="unm-lead">
                Padahal layanan ini gratis untuk warga.{' '}
                <strong>Nanti akan kembali normal setelah blokiran dibuka</strong> oleh Diskominfo
                Jombang.
              </p>
            </div>

            {/* Single Sleek Inline Downtime Bar */}
            <div className="unm-timer-bar" role="status" aria-live="polite">
              <span className="unm-timer-label">
                <ShieldAlert size={14} />
                <span>Terblokir sejak 15 Des</span>
              </span>
              <strong className="unm-timer-value">
                {downtime.ready
                  ? `${pad2(downtime.days)}h ${pad2(downtime.hours)}j ${pad2(downtime.minutes)}m ${pad2(downtime.seconds)}d`
                  : '--h --j --m --d'}
              </strong>
            </div>

            <a
              href={UNDER_FACTS.upstreamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="unm-hero-official-btn"
            >
              <span className="unm-hero-official-icon" aria-hidden="true">
                <ExternalLink size={16} />
              </span>
              <span className="unm-hero-official-copy">
                <strong>Buka Portal Resmi Diskominfo</strong>
                <small>{UNDER_FACTS.upstreamHost} · Tab baru</small>
              </span>
              <span className="unm-hero-official-arrow" aria-hidden="true">
                <ArrowUpRight size={16} />
              </span>
            </a>
          </m.section>

          {/* Compact 3-Column Metric Bar (fits 100% in 1 row, no clutter) */}
          <m.section
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.42, delay: 0.06, ease: EASE_SILK}}
            className="unm-metric-strip"
            aria-label="Ringkasan Pantau Jombang"
          >
            <div>
              <strong>59rb+</strong>
              <span>Dibuka</span>
            </div>
            <div>
              <strong>12rb+</strong>
              <span>Warga</span>
            </div>
            <div className="is-free">
              <strong>Rp 0</strong>
              <span>Gratis</span>
            </div>
          </m.section>

          {/* Concise Native Segmented Control */}
          <m.section
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.42, delay: 0.1, ease: EASE_SILK}}
            className="unm-sheet-card"
          >
            <div className="unm-segmented" role="tablist" aria-label="Ringkasan info">
              {MOBILE_TABS.map(tab => {
                const selected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`unm-seg-btn ${selected ? 'is-active' : ''}`}
                  >
                    {selected && (
                      <m.span
                        layoutId="unm-seg-indicator"
                        className="unm-seg-pill"
                        transition={{type: 'spring', stiffness: 460, damping: 36}}
                      />
                    )}
                    <span className="unm-seg-label">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <m.div
                key={currentMobileTab.id}
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                transition={{duration: 0.2, ease: EASE_SILK}}
                className="unm-seg-body"
              >
                <h2>{currentMobileTab.title}</h2>
                <p>{currentMobileTab.summary}</p>
                <div className="unm-chip-row">
                  {currentMobileTab.chips.map(chip => (
                    <span key={chip} className="unm-info-chip">
                      <HeartHandshake size={12} />
                      <span>{chip}</span>
                    </span>
                  ))}
                </div>
              </m.div>
            </AnimatePresence>
          </m.section>

          {/* Compact Live Check & Share Card (No duplicate Weather card!) */}
          <m.section
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.42, delay: 0.14, ease: EASE_SILK}}
            className={`unm-probe-card is-${probe.state}`}
          >
            <div className="unm-probe-head">
              <span className="unm-probe-tag">
                <Activity size={13} />
                <span>Status Koneksi</span>
              </span>
              {probe.checkedAt && (
                <span className="unm-probe-meta">
                  {probe.checkedAt} · {probe.latencyMs}ms
                </span>
              )}
            </div>

            <h3>
              {probe.state === 'idle'
                ? 'Sumber CCTV Masih Diblokir (403)'
                : probe.headline}
            </h3>

            <div className="unm-probe-row">
              {probe.state === 'recovered' ? (
                <m.button
                  whileTap={{scale: 0.96}}
                  type="button"
                  onClick={() => window.location.assign('/pantau')}
                  className="unm-btn-check"
                >
                  <ArrowUpRight size={14} />
                  <span>Buka Peta CCTV</span>
                </m.button>
              ) : (
                <m.button
                  whileTap={{scale: 0.96}}
                  type="button"
                  onClick={runCheck}
                  disabled={probe.state === 'checking'}
                  className="unm-btn-check"
                >
                  <RefreshCw size={14} className={probe.state === 'checking' ? 'spin' : ''} />
                  <span>{probe.state === 'checking' ? 'Mengecek...' : 'Cek Status'}</span>
                </m.button>
              )}

              <a
                href={`https://wa.me/?text=${encodeURIComponent(UNDER_FACTS.shareText)}`}
                target="_blank"
                rel="noreferrer"
                className="unm-btn-wa"
              >
                <Share2 size={14} />
                <span>Bagikan WA</span>
              </a>
            </div>
          </m.section>
        </div>

        {/* Sticky Native Bottom Bar — Single Primary Action (Cuaca Aktif) + Copy */}
        <div className="unm-bottom-dock">
          <Link href="/cuaca" className="unm-dock-primary">
            <CloudRain size={17} />
            <span>Cuaca Jombang (Aktif)</span>
            <ArrowUpRight size={15} />
          </Link>

          <m.button
            whileTap={{scale: 0.92}}
            type="button"
            onClick={copyShare}
            className={`unm-dock-icon-btn ${copied ? 'is-copied' : ''}`}
            aria-label="Salin info status"
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
          </m.button>
        </div>

        <AnimatePresence>
          {copied && (
            <m.div
              initial={{opacity: 0, y: 12, scale: 0.95}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 8, scale: 0.95}}
              transition={{duration: 0.2, ease: EASE_SILK}}
              className="unm-toast"
              role="status"
            >
              <Check size={14} />
              <span>Info Pantau Jombang tersalin!</span>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
