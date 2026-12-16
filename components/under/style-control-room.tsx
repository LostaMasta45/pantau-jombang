'use client';

import Link from 'next/link';
import {useCallback, useState, type PointerEvent} from 'react';
import {m} from 'motion/react';
import {
  ArrowUpRight,
  Check,
  CloudRain,
  Copy,
  Lock,
  Radio,
  RefreshCw,
  Server,
  ShieldX,
  Terminal,
  Users,
  WifiOff,
} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import {
  SAMPLE_CHANNELS,
  UNDER_FACTS,
  pad2,
  useCopyShare,
  useDowntimeClock,
  useLiveStatusProbe,
} from './under-data';

type LogLine = {
  id: string;
  tag: 'OK' | 'ERR' | 'INFO' | 'WAIT';
  text: string;
};

const INITIAL_LOGS: LogLine[] = [
  {id: '1', tag: 'OK', text: 'Pantau Jombang VPS & Web Engine ........ ONLINE (100%)'},
  {id: '2', tag: 'OK', text: 'Layanan Cuaca Jombang (/cuaca) ......... ONLINE (BMKG)'},
  {id: '3', tag: 'OK', text: 'Stream Sharing & Snapshot Cache ........ AKTIF (1 conn/cam)'},
  {id: '4', tag: 'ERR', text: 'Upstream cctv.jombangkab.go.id/v2/ ..... HTTP 403 FORBIDDEN'},
  {id: '5', tag: 'WAIT', text: 'Status: Menunggu pembukaan blokir (whitelist) Diskominfo Jombang'},
];

export function StyleControlRoom() {
  const [selectedChannel, setSelectedChannel] = useState<(typeof SAMPLE_CHANNELS)[number]>(SAMPLE_CHANNELS[0]);
  const [logs, setLogs] = useState<LogLine[]>(INITIAL_LOGS);
  const [runningDiag, setRunningDiag] = useState(false);
  const [pointer, setPointer] = useState({x: 50, y: 24});
  const downtime = useDowntimeClock();
  const {runCheck} = useLiveStatusProbe();
  const {copied, copyShare} = useCopyShare();

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setPointer({x, y});
  }, []);

  const runDiagnostic = useCallback(async () => {
    if (runningDiag) return;
    setRunningDiag(true);
    setLogs([
      {id: 'run-1', tag: 'INFO', text: 'Memulai uji diagnostik jalur koneksi Pantau Jombang...'},
    ]);

    const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

    await wait(240);
    setLogs(prev => [
      ...prev,
      {id: 'run-2', tag: 'OK', text: '[1/4] Aplikasi Pantau Jombang (Gratis, 0 Iklan) .... AKTIF'},
    ]);

    await wait(240);
    setLogs(prev => [
      ...prev,
      {id: 'run-3', tag: 'OK', text: '[2/4] Stream Multiplexer (1 koneksi/kamera) ....... SIAP'},
    ]);

    const result = await runCheck();
    await wait(180);

    setLogs(prev => [
      ...prev,
      {
        id: 'run-4',
        tag: result.state === 'recovered' ? 'OK' : 'ERR',
        text:
          result.state === 'recovered'
            ? `[3/4] Sumber Diskominfo Jombang ................... TERBUKA (${result.liveCount} kamera)`
            : `[3/4] Sumber cctv.jombangkab.go.id/v2/ ............ 403 FORBIDDEN (${result.latencyMs ?? 0}ms)`,
      },
      {
        id: 'run-5',
        tag: result.state === 'recovered' ? 'OK' : 'WAIT',
        text:
          result.state === 'recovered'
            ? '[4/4] Semua siaran siap diakses kembali di /pantau.'
            : '[4/4] Akses masih diblokir Diskominfo meski layanan 100% gratis untuk warga.',
      },
    ]);

    setRunningDiag(false);
  }, [runningDiag, runCheck]);

  return (
    <div
      className="under-control"
      onPointerMove={handlePointerMove}
      style={
        {
          '--ctrl-x': `${pointer.x}%`,
          '--ctrl-y': `${pointer.y}%`,
        } as React.CSSProperties
      }
    >
      <div className="under-control-grid-bg" aria-hidden="true" />
      <div className="under-control-spotlight" aria-hidden="true" />

      <div className="under-control-shell">
        {/* Top Telemetry Bar */}
        <header className="under-ctrl-header">
          <div className="under-ctrl-brand">
            <Link href="/" className="under-brand-link" aria-label="Pantau Jombang">
              <BrandLogo size="header" onDark noTagline />
            </Link>
            <span className="under-ctrl-divider" aria-hidden="true" />
            <span className="under-ctrl-tag">MONITORING ROOM // REV 2.4</span>
          </div>

          <div className="under-ctrl-status-strip">
            <span className="under-ctrl-signal-badge">
              <span className="under-ctrl-led" />
              <span>UPSTREAM 403 BLOCKED</span>
            </span>
            <Link href="/cuaca" className="under-ctrl-weather-btn">
              <CloudRain size={15} />
              <span>Cuaca Online</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </header>

        {/* Main Split Layout */}
        <div className="under-ctrl-main">
          {/* Left Column: Headline + Architecture + Terminal */}
          <section className="under-ctrl-left">
            <div className="under-ctrl-eyebrow">
              <Radio size={14} />
              <span>SIGNAL INTERCEPTED · SEJAK {UNDER_FACTS.blockedSinceLabel.toUpperCase()}</span>
            </div>

            <h1 className="under-ctrl-title">
              Sinyal CCTV Terputus.
              <span>Diblokir Diskominfo Jombang.</span>
            </h1>

            <p className="under-ctrl-desc">
              Pantau Jombang tetap berjalan normal, namun akses ke sumber{' '}
              <code>{UNDER_FACTS.upstreamHost}</code> diblokir (<code>403 Forbidden</code>). Padahal
              platform ini <strong>100% gratis tanpa iklan</strong>, telah membantu{' '}
              <strong>{UNDER_FACTS.visitors} warga</strong> ({UNDER_FACTS.views} tayangan), dan sudah
              dioptimasi agar super ringan ke server Diskominfo.
            </p>

            {/* Telemetry Metrics */}
            <div className="under-ctrl-metrics">
              <div className="under-ctrl-metric">
                <span>DURASI BLOKIR</span>
                <strong className="under-mono">
                  {downtime.ready
                    ? `${pad2(downtime.days)}H ${pad2(downtime.hours)}J ${pad2(downtime.minutes)}M ${pad2(downtime.seconds)}D`
                    : '--H --J --M --D'}
                </strong>
              </div>
              <div className="under-ctrl-metric">
                <span>TAYANGAN WARGA</span>
                <strong>{UNDER_FACTS.views}</strong>
              </div>
              <div className="under-ctrl-metric is-emerald">
                <span>BIAYA &amp; IKLAN</span>
                <strong>{UNDER_FACTS.cost} · GRATIS</strong>
              </div>
            </div>

            {/* Stream Sharing Flow Proof */}
            <div className="under-ctrl-flow" aria-label="Arsitektur hemat server">
              <div className="under-ctrl-flow-node">
                <Users size={16} />
                <div>
                  <strong>12.000+ Warga</strong>
                  <span>Akses gratis</span>
                </div>
              </div>
              <span className="under-ctrl-flow-line" aria-hidden="true" />
              <div className="under-ctrl-flow-node is-emerald">
                <Server size={16} />
                <div>
                  <strong>Pantau Jombang</strong>
                  <span>1 koneksi / kamera</span>
                </div>
              </div>
              <span className="under-ctrl-flow-line is-blocked" aria-hidden="true" />
              <div className="under-ctrl-flow-node is-danger">
                <ShieldX size={16} />
                <div>
                  <strong>Diskominfo</strong>
                  <span>403 Blocked</span>
                </div>
              </div>
            </div>

            {/* Interactive Diagnostic Console */}
            <div className="under-ctrl-terminal">
              <div className="under-ctrl-terminal-bar">
                <div className="under-ctrl-terminal-title">
                  <Terminal size={14} />
                  <span>LIVE DIAGNOSTIC CONSOLE</span>
                </div>
                <button
                  type="button"
                  onClick={runDiagnostic}
                  disabled={runningDiag}
                  className="under-ctrl-run-btn"
                >
                  <RefreshCw size={13} className={runningDiag ? 'spin' : ''} />
                  <span>{runningDiag ? 'Menguji...' : 'Jalankan Uji Koneksi'}</span>
                </button>
              </div>
              <div className="under-ctrl-terminal-body">
                {logs.map(line => (
                  <div key={line.id} className={`under-ctrl-log is-${line.tag.toLowerCase()}`}>
                    <span className="under-ctrl-log-tag">[{line.tag}]</span>
                    <span>{line.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right Column: Interactive 4-Channel Monitor Wall */}
          <section className="under-ctrl-right" aria-label="Simulasi dinding monitor CCTV">
            <div className="under-ctrl-wall-head">
              <span>FEED WALL · 65 KAMERA TERDAMPAK</span>
              <span className="under-ctrl-wall-hint">Klik kamera untuk inspeksi</span>
            </div>

            <div className="under-ctrl-wall">
              {SAMPLE_CHANNELS.map(channel => {
                const active = channel.id === selectedChannel.id;
                return (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={() => setSelectedChannel(channel)}
                    className={`under-ctrl-feed ${active ? 'is-selected' : ''}`}
                  >
                    <div className="under-ctrl-feed-noise" aria-hidden="true" />
                    <div className="under-ctrl-feed-scan" aria-hidden="true" />

                    <div className="under-ctrl-feed-top">
                      <span className="under-ctrl-ch-id">{channel.id}</span>
                      <span className="under-ctrl-ch-lock">
                        <Lock size={11} />
                        <span>403</span>
                      </span>
                    </div>

                    <div className="under-ctrl-feed-center">
                      <WifiOff size={22} />
                      <span>NO SIGNAL</span>
                    </div>

                    <div className="under-ctrl-feed-bottom">
                      <strong>{channel.name}</strong>
                      <span>{channel.coord}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Channel Inspector */}
            <m.div
              key={selectedChannel.id}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.2}}
              className="under-ctrl-inspector"
            >
              <div className="under-ctrl-inspector-head">
                <div>
                  <span className="under-ctrl-inspector-kicker">
                    INSPEKSI KANAL · {selectedChannel.id}
                  </span>
                  <h2>{selectedChannel.name}</h2>
                  <p>{selectedChannel.area}</p>
                </div>
                <span className="under-ctrl-403-chip">HTTP 403</span>
              </div>

              <div className="under-ctrl-inspector-note">
                <span>Catatan:</span> {selectedChannel.note} — sementara tertahan karena IP server kami
                belum dibuka oleh Diskominfo Jombang.
              </div>

              <div className="under-ctrl-inspector-actions">
                <button type="button" onClick={copyShare} className="under-ctrl-action-btn">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? 'Info Tersalin' : 'Salin Info Status'}</span>
                </button>
                <Link href="/cuaca" className="under-ctrl-action-btn is-primary">
                  <CloudRain size={14} />
                  <span>Buka Cuaca Jombang</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </m.div>
          </section>
        </div>
      </div>
    </div>
  );
}
