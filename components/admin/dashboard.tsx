'use client';
import {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import type {REALTIME_SUBSCRIBE_STATES} from '@supabase/supabase-js';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {Activity, ArrowUpRight, Camera, ChartNoAxesCombined, CircleUserRound, Ellipsis, LayoutDashboard, LogOut, MapPin, Radio, RefreshCw, ShieldCheck, Users} from 'lucide-react';
import {ThemeToggle} from '@/components/theme-toggle';
import {BrandLogo} from '@/components/brand-logo';
import {StatValue} from '@/components/analytics/stat-value';
import {Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger} from '@/components/ui/dialog';
import {VisitorReport} from './visitor-report';
import {AnalyticsHealth, VisitorActivity, VisitorChart, VisitorLocationSummary} from './visitor-insights';
import './visitor-dashboard.css';
import type {AdminAccess} from '@/lib/admin/auth';
import type {AdminSummary, CameraStats, VisitorLocation} from '@/lib/analytics/types';

const CameraMonitoring = dynamic(() => import('./camera-monitoring').then(module => module.CameraMonitoring));
const SystemMonitoring = dynamic(() => import('./camera-monitoring').then(module => module.SystemMonitoring));
const VisitorMap = dynamic(() => import('./visitor-map'), {ssr: false, loading: () => <div className="admin-map-loading">Menyiapkan peta…</div>});
export type AdminTab = 'overview' | 'realtime' | 'cameras' | 'locations' | 'access' | 'system';
type CatalogCamera = {id: number; name: string; category: string};
type Account = AdminAccess & {is_owner: boolean; created_at: string};
type Audit = {id: number; actor_id: string | null; target_email: string; action: string; created_at: string};
const tabs = [
  {id: 'overview', label: 'Ringkasan', icon: LayoutDashboard},
  {id: 'realtime', label: 'Aktivitas realtime', icon: Activity},
  {id: 'cameras', label: 'Monitoring CCTV', icon: Camera},
  {id: 'system', label: 'Kesehatan Sistem', icon: Activity, owner: true},
  {id: 'locations', label: 'Peta pengunjung', icon: MapPin, owner: true},
  {id: 'access', label: 'Pengaturan akses', icon: ShieldCheck, owner: true},
] as const;
const mobileTabs = [
  {id: 'overview', label: 'Ringkasan', icon: LayoutDashboard},
  {id: 'realtime', label: 'Aktivitas', icon: Activity},
  {id: 'cameras', label: 'CCTV', icon: Camera},
] as const;
const reportPeriods = [{days: 7, label: '7 hari'}, {days: 30, label: '30 hari'}] as const;
const count = (value?: number) => value === undefined ? '—' : value.toLocaleString('id-ID');
const dateTime = (value: string | null) => value ? new Date(value).toLocaleString('id-ID', {timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) + ' WIB' : 'Belum diamati';
const phaseLabels: Record<string, string> = {connecting: 'Menghubungkan', connected: 'Terhubung', unavailable: 'Gagal terhubung', paused: 'Dijeda'};

class RequestError extends Error { constructor(public status: number, message: string) {super(message);} }
async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, {cache: 'no-store', signal}); const body = await response.json();
  if (!response.ok) throw new RequestError(response.status, body.error || 'Data belum tersedia.');
  return body as T;
}

export function AdminDashboard({access, tab, cameras}: {access: AdminAccess; tab: AdminTab; cameras: CatalogCamera[]}) {
  const [days, setDays] = useState(7); const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [dataDays, setDataDays] = useState(7);
  const [hourly, setHourly] = useState<{days: number; hours: number[] | null} | null>(null);
  const [locations, setLocations] = useState<VisitorLocation[]>([]); const [accounts, setAccounts] = useState<Account[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]); const [error, setError] = useState(''); const [loaded, setLoaded] = useState(false);
  const [realtime, setRealtime] = useState(false); const [version, setVersion] = useState(0); const [signingOut, setSigningOut] = useState(false);
  const current = tabs.find(item => item.id === tab)!;
  const allowedTabs = tabs.filter(item => !('owner' in item) || access.role === 'superadmin');
  const isMoreTab = !mobileTabs.some(item => item.id === tab);

  useEffect(() => {
    if (tab === 'cameras' || tab === 'system') {setLoaded(true); setError(''); return;}
    let alive = true; let inflight = false; let last = 0; let scheduled: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController(); let unsubscribe = () => {};
    setLoaded(false); setError(''); setRealtime(false);
    async function load() {
      if (!alive || inflight || document.hidden) return;
      inflight = true; last = Date.now();
      try {
        const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]);
        const [overview, geo, users] = await Promise.all([
          getJson<AdminSummary>(`/api/admin/summary?days=${days}`, signal),
          tab === 'locations' ? getJson<{locations: VisitorLocation[]}>('/api/admin/locations', signal) : null,
          tab === 'access' ? getJson<{accounts: Account[]; audit: Audit[]}>('/api/admin/access', signal) : null,
        ]);
        if (!alive) return;
        setSummary(overview); setDataDays(days); if (geo) setLocations(geo.locations); if (users) {setAccounts(users.accounts); setAudit(users.audit);}
        setError('');
      } catch (failure) {
        if (!alive) return;
        if (failure instanceof RequestError && [401,403].includes(failure.status)) {
          setSummary(null); setLocations([]); setAccounts([]); setAudit([]);
          window.location.replace('/admin/login'); return;
        }
        setError(failure instanceof RequestError ? failure.message : 'Koneksi terputus. Data terakhir mungkin belum terbaru.');
      } finally {inflight = false; if (alive) setLoaded(true);}
    }
    function changed() {
      if (scheduled) return;
      scheduled = setTimeout(() => {scheduled = undefined; void load();}, Math.max(0,5000-(Date.now()-last)));
    }
    void load(); const timer = setInterval(() => void load(), 30000);
    const visibility = () => {if (!document.hidden) void load();};
    document.addEventListener('visibilitychange', visibility);
    void import('@/lib/supabase/browser').then(async ({browserSupabase}) => {
      if (!alive) return;
      const client = browserSupabase();
      await client.realtime.setAuth();
      if (!alive) return;
      const channel = client.channel('cctv:admin', {config: {private: true}})
        .on('broadcast', {event: 'changed'}, changed)
        .subscribe((status: REALTIME_SUBSCRIBE_STATES) => {if (alive) setRealtime(status === 'SUBSCRIBED');});
      unsubscribe = () => {void client.removeChannel(channel);};
    }).catch(() => {if (alive) setRealtime(false);});
    return () => {alive = false; abort.abort(); clearInterval(timer); clearTimeout(scheduled); unsubscribe(); document.removeEventListener('visibilitychange', visibility);};
  }, [days, tab, version]);

  const overviewReady = tab === 'overview' && summary !== null && dataDays === days;
  useEffect(() => {
    if (!overviewReady) return;
    const abort = new AbortController();
    let lastAttempt = 0;
    async function loadHours() {
      if (document.hidden || Date.now() - lastAttempt < 300000) return;
      lastAttempt = Date.now();
      try {
        const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]);
        const {hours} = await getJson<{hours: number[]}>(`/api/admin/camera-hours?days=${days}`, signal);
        if (!abort.signal.aborted) setHourly({days, hours});
      } catch {
        if (!abort.signal.aborted) {
          setHourly(previous => previous?.days === days && previous.hours ? previous : {days, hours: null});
        }
      }
    }
    void loadHours();
    const timer = setInterval(() => void loadHours(), 300000);
    const visibility = () => void loadHours();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      abort.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [days, overviewReady, version]);

  async function logout() {
    setSigningOut(true);
    try {
      const response = await fetch('/api/admin/auth/logout', {method: 'POST', signal: AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error(); window.location.assign('/admin/login');
    } catch {setError('Keluar belum berhasil. Silakan coba lagi.'); setSigningOut(false);}
  }
  const opens = summary?.cameras.reduce((sum, item) => sum+item.opens, 0);
  const recentFailures = summary?.cameras.filter(item => item.status === 'unavailable' && item.observedAt && Date.now()-Date.parse(item.observedAt)<900000) ?? [];
  return <div className="admin-shell" data-admin-tab={tab}>
    <a href="#admin-main" className="skip-link">Langsung ke dashboard</a>
    <aside className="admin-sidebar"><Link href="/admin" className="admin-brand" aria-label="Pantau Jombang, dashboard admin"><div><BrandLogo size="compact" noTagline/><small>RUANG PENGELOLA</small></div></Link>
      <nav aria-label="Navigasi admin">{allowedTabs.map(({id,label,icon: Icon}) => <Link key={id} href={id === 'overview' ? '/admin' : `/admin?tab=${id}`} prefetch={false} aria-current={tab === id ? 'page' : undefined}><Icon size={18}/><span>{label}</span></Link>)}</nav>
      <div className="admin-sidebar-foot"><span className="admin-role"><ShieldCheck size={15}/>{access.role === 'superadmin' ? 'Superadmin' : 'Admin'}</span><p>{access.email}</p><Link href="/" target="_blank" rel="noopener noreferrer">Lihat situs utama<ArrowUpRight size={15}/></Link></div>
    </aside>
    <div className="admin-workspace"><header className="admin-topbar"><span><span className={`admin-live-dot ${realtime ? 'is-connected' : ''}`}/>{realtime ? 'Sinyal pembaruan terhubung' : 'Pembaruan setiap 30 detik'}</span>
      <Link href="/admin" className="admin-mobile-brand" aria-label="Pantau Jombang, ringkasan admin"><BrandLogo size="compact" noTagline/></Link>
      <p className="admin-mobile-topbar-title">Ruang pengelola</p>
      <div><ThemeToggle/><button type="button" className="admin-icon-button" aria-label="Keluar dari admin" disabled={signingOut} onClick={() => void logout()}><LogOut size={18}/></button></div>
    </header>
      <main id="admin-main" className="admin-main"><div className="admin-page-heading"><div><span className="admin-eyebrow">PANTAU JOMBANG / {access.role === 'superadmin' ? 'SUPERADMIN' : 'ADMIN'}</span><h1>{current.label}<span>.</span></h1><p>{tab === 'overview' ? 'Lihat seberapa ramai Pantau Jombang dan kamera mana yang paling sering dibuka.' : tab === 'realtime' ? 'Lihat aktivitas pengunjung Pantau Jombang dalam 90 detik terakhir.' : tab === 'cameras' ? 'Pemeriksaan terpusat, kesegaran gambar, dan histori sampel lokal.' : tab === 'system' ? 'Kesehatan aplikasi dan worker di lingkungan lokal.' : tab === 'locations' ? 'Hanya area perkiraan dari pengunjung yang menyetujui.' : 'Atur akun yang dapat membuka ruang pengelola.'}</p></div>
        <div className="admin-toolbar"><label className="sr-only" htmlFor="admin-days">Rentang laporan</label><select id="admin-days" value={days} onChange={event => setDays(Number(event.target.value))}><option value={7}>7 hari terakhir</option><option value={30}>30 hari terakhir</option></select>
          {tab === 'overview' && <div className="admin-mobile-period-control" role="group" aria-label="Rentang laporan">
            {reportPeriods.map(period => <button key={period.days} type="button" aria-pressed={days === period.days} onClick={() => setDays(period.days)}>{period.label}</button>)}
          </div>}
          <button type="button" className="admin-icon-button" aria-label="Perbarui dashboard" onClick={() => setVersion(value => value+1)}><RefreshCw size={17}/></button>
        </div></div>
        {error && <div className="admin-notice" role="alert">{error}<button type="button" onClick={() => setVersion(value => value+1)}>Coba lagi</button></div>}
        {tab === 'cameras' ? <CameraMonitoring cameras={cameras} superadmin={access.role === 'superadmin'} version={version}/> : tab === 'system' ? <SystemMonitoring version={version}/> : <>
        {tab === 'overview' && <VisitorReport summary={summary} days={summary ? dataDays : days} opens={opens} cameras={cameras} hours={hourly?.days === dataDays ? hourly.hours : undefined}/>}
        {tab === 'realtime' && <section className="admin-mobile-live" aria-label="Pengunjung online">
          <div className="admin-mobile-live-label"><Radio size={19} aria-hidden="true"/> Pantau Jombang saat ini</div>
          <strong>{count(summary?.stats.online)}</strong>
          <p>Browser aktif dalam 90 detik terakhir</p>
          <div className="admin-mobile-live-status"><span className={`admin-live-dot ${realtime && !error ? 'is-connected' : ''}`}/>{error ? 'Data terakhir' : realtime ? 'Pembaruan realtime' : 'Diperbarui setiap 30 detik'}</div>
        </section>}
        <div className="admin-health-section"><AnalyticsHealth stats={summary?.stats} stale={Boolean(error)}/></div>
        {!loaded && summary && <p className="visitor-refreshing" role="status">Mengambil laporan {days} hari… Data sebelumnya tetap ditampilkan sampai pembaruan selesai.</p>}
        <div className="admin-metrics">{[
          {label: 'Sedang online', value: summary?.stats.online, icon: Radio, note: 'Browser aktif · 90 detik', primary: true},
          {label: 'Pengunjung hari ini', value: summary?.stats.today, icon: Users, note: 'Browser unik · WIB'},
          {label: 'Total kunjungan', value: summary?.stats.visits, icon: ChartNoAxesCombined, note: 'Sejak statistik diaktifkan'},
          {label: 'Kamera dibuka', value: opens, icon: Camera, note: `${dataDays} hari terakhir`},
        ].map(({label,value,icon: Icon,note,primary}, index) => <motion.article key={label} className={`admin-metric${primary ? ' admin-metric-primary' : ''}`} initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: .2, delay: index*.04}}><div><span>{label}</span><span className="visitor-metric-icon"><Icon size={18}/></span></div><strong><StatValue value={value}/></strong><small>{note}</small></motion.article>)}</div>
        {!loaded && !summary && <div className="admin-panel admin-empty" role="status">Mengambil data dashboard…</div>}
        {summary && <>
          {tab === 'overview' && <><div className="admin-overview-grid"><VisitorChart daily={summary.daily}/><section className="admin-panel"><div className="admin-panel-heading"><h2>Kamera terpopuler</h2><Camera size={18}/></div>{summary.cameras.length ? <ol className="admin-popular">{summary.cameras.slice(0,5).map((item,index) => <li key={item.cameraId}><span className="admin-rank">0{index+1}</span><div><strong>{cameras.find(camera => camera.id === item.cameraId)?.name ?? `Kamera ${item.cameraId}`}</strong><small>{count(item.opens)} kali dibuka</small></div><Link href={`/pantau?camera=${item.cameraId}`} target="_blank" rel="noopener noreferrer" aria-label={`Buka kamera ${item.cameraId}`}><ArrowUpRight size={17}/></Link></li>)}</ol> : <Empty text="Belum ada kamera yang dibuka pada periode ini."/>}<Link className="admin-inline-link" href="/admin?tab=cameras">Lihat seluruh kamera <ArrowUpRight size={15}/></Link></section></div>
            <div className="admin-overview-grid"><section className="admin-panel"><div className="admin-panel-heading"><h2>Catatan pemantauan</h2><Activity size={18}/></div><p className="admin-panel-copy">{recentFailures.length ? `${recentFailures.length} kamera memiliki pengamatan gagal terhubung dalam 15 menit terakhir.` : 'Belum ada pengamatan gagal terhubung dalam 15 menit terakhir.'}</p><p className="admin-panel-copy">Hasil berasal dari percobaan pemutar, bukan pemeriksaan uptime seluruh kamera. Kamera yang belum diamati tetap berstatus belum diketahui.</p><Link className="admin-inline-link" href="/admin?tab=cameras">Buka monitoring CCTV <ArrowUpRight size={15}/></Link></section><section className="admin-panel"><div className="admin-panel-heading"><h2>Aktivitas saat ini</h2><CircleUserRound size={18}/></div><p className="admin-large-number">{count(summary.stats.online)}<span> browser online</span></p><p className="admin-panel-copy">Beberapa tab pada browser yang sama dihitung satu pengunjung. ID yang ditampilkan bersifat acak.</p><Link className="admin-inline-link" href="/admin?tab=realtime">Lihat aktivitas realtime <ArrowUpRight size={15}/></Link></section></div></>}
          {tab === 'realtime' && <VisitorActivity activity={summary.activity} cameras={cameras} online={summary.stats.online}/>}
          {tab === 'locations' && <section className="admin-panel"><div className="admin-panel-heading"><h2>Persebaran pengunjung</h2><span className="admin-tag">Khusus superadmin</span></div><p className="admin-panel-copy">{count(locations.length)} lokasi berizin dalam 24 jam terakhir, maksimal 1.000 terbaru. Lingkaran menunjukkan area perkiraan; akurasi perangkat dapat lebih rendah dari 1 km.</p><VisitorLocationSummary locations={locations}/><VisitorMap locations={locations}/>{!locations.length && <Empty text="Belum ada lokasi yang dibagikan. Pengunjung yang melewati izin tetap dapat menggunakan situs."/>}{locations.length>0 && <details className="admin-details"><summary>Lihat daftar area & waktu</summary><div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Daftar lokasi berizin"><table><thead><tr><th>Pengunjung</th><th>Area perkiraan</th><th>Radius</th><th>Diambil</th><th>Status</th></tr></thead><tbody>{locations.map(point => <tr key={point.visitor}><td>#{point.visitor}</td><td>{point.lat.toFixed(2)}, {point.lng.toFixed(2)}</td><td>{count(Math.round(point.accuracy))} m</td><td>{dateTime(point.capturedAt)}</td><td>{point.online ? 'Online' : 'Sebelumnya'}</td></tr>)}</tbody></table></div></details>}</section>}
          {tab === 'access' && <AccessManager accounts={accounts} audit={audit} actorId={access.user_id} refresh={() => setVersion(value => value+1)}/>}
        </>}
        </>}
        <footer className="admin-footer"><span>{summary ? `Diperbarui ${dateTime(summary.stats.updatedAt)}` : 'Menunggu layanan data'} · Estimasi berdasarkan browser</span><Link href="/privasi">Privasi & retensi data</Link></footer>
      </main></div>
    <nav className="mobile-dock floating-mobile-dock admin-mobile-nav" aria-label="Navigasi admin mobile">
      <div className="floating-dock-surface" aria-hidden="true"/>
      {mobileTabs.map(({id, label, icon: Icon}) => <Link key={id} className="floating-dock-link" href={id === 'overview' ? '/admin' : `/admin?tab=${id}`} prefetch={false} aria-current={tab === id ? 'page' : undefined}>
        <span className="floating-dock-symbol"><Icon size={21} aria-hidden="true"/></span><span className="floating-dock-label">{label}</span>
      </Link>)}
      <Dialog>
        <DialogTrigger asChild><button type="button" className="floating-dock-link" data-current={isMoreTab || undefined}>
          <span className="floating-dock-symbol"><Ellipsis size={23} aria-hidden="true"/></span><span className="floating-dock-label">Lainnya</span>
        </button></DialogTrigger>
        <DialogContent className="admin-mobile-menu">
          <DialogTitle>Menu pengelola</DialogTitle>
          <DialogDescription>{access.email}</DialogDescription>
          <div className="admin-mobile-menu-links">
            {allowedTabs.filter(item => 'owner' in item).map(({id, label, icon: Icon}) => <DialogClose asChild key={id}>
              <Link href={`/admin?tab=${id}`} prefetch={false} aria-current={tab === id ? 'page' : undefined}><Icon size={18} aria-hidden="true"/>{label}</Link>
            </DialogClose>)}
            <DialogClose asChild><Link href="/" target="_blank" rel="noopener noreferrer"><ArrowUpRight size={18} aria-hidden="true"/> Lihat situs utama</Link></DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
  </div>;
}

function Empty({text}: {text: string}) {return <div className="admin-empty">{text}</div>;}
function CameraTable({cameras,stats,days}: {cameras: CatalogCamera[]; stats: CameraStats[]; days: number}) {
  const [query, setQuery] = useState('');
  const rows = cameras.map(camera => ({...camera, stats: stats.find(item => item.cameraId === camera.id)}))
    .filter(camera => `${camera.name} ${camera.id} ${camera.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b) => (b.stats?.opens ?? 0)-(a.stats?.opens ?? 0) || a.name.localeCompare(b.name,'id'));
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Katalog & pengamatan</h2><p>{cameras.length} kamera · laporan {days} hari terakhir</p></div><label className="admin-search"><span className="sr-only">Cari kamera</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari kamera atau lokasi…" type="search"/></label></div>
    <p className="admin-panel-copy">Status pengamatan lebih dari 15 menit ditandai sebagai data lama. Kegagalan dapat dipengaruhi jaringan pengunjung. Tidak ada pemindaian seluruh sumber secara otomatis.</p>
    <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Monitoring CCTV"><table><thead><tr><th>Kamera</th><th>Dibuka</th><th>Berhasil terhubung</th><th>Gagal terhubung</th><th>Pengamatan terakhir</th><th>Waktu WIB</th><th><span className="sr-only">Buka kamera</span></th></tr></thead><tbody>{rows.map(camera => {
      const observed = camera.stats?.observedAt; const stale = observed && Date.now()-Date.parse(observed)>900000;
      return <tr key={camera.id}><td><strong>{camera.name}</strong><small className="admin-cell-subtitle">#{camera.id} · {camera.category}</small></td><td>{count(camera.stats?.opens ?? 0)}</td><td>{count(camera.stats?.connections ?? 0)}</td><td>{count(camera.stats?.failures ?? 0)}</td><td><span className={`admin-status ${!stale && camera.stats?.status === 'connected' ? 'admin-status-good' : !stale && camera.stats?.status === 'unavailable' ? 'admin-status-alert' : ''}`}>{camera.stats?.status ? `${phaseLabels[camera.stats.status]}${stale ? ' · data lama' : ''}` : 'Belum diketahui'}</span></td><td>{dateTime(observed ?? null)}</td><td><Link href={`/pantau?camera=${camera.id}`} target="_blank" rel="noopener noreferrer" className="admin-icon-button" aria-label={`Buka ${camera.name}`}><ArrowUpRight size={17}/></Link></td></tr>;
    })}</tbody></table>{!rows.length && <Empty text="Tidak ada kamera yang sesuai pencarian."/>}</div>
  </section>;
}

function AccessManager({accounts,audit,actorId,refresh}: {accounts: Account[]; audit: Audit[]; actorId: string; refresh: () => void}) {
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [activationUrl, setActivationUrl] = useState('');
  async function update(account: Account, changes: {active?: boolean; role?: string}) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/admin/access', {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({userId: account.user_id, active: account.active, role: account.role, ...changes}), signal: AbortSignal.timeout(12000)});
      const body = await response.json(); if (!response.ok) throw new Error(body.error);
      setMessage('Pengaturan akses sudah disimpan.'); refresh();
    } catch (error) {setMessage(error instanceof Error ? error.message : 'Pengaturan belum berhasil.');}
    finally {setBusy(false);}
  }
  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(''); setActivationUrl(''); const form = event.currentTarget; const input = new FormData(form);
    try {
      const response = await fetch('/api/admin/access', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email: input.get('email'), role: input.get('role')}), signal: AbortSignal.timeout(20000)});
      const body = await response.json(); if (!response.ok) throw new Error(body.error);
      setActivationUrl(body.activationUrl); setMessage('Akun ditambahkan. Salin tautan aktivasi dan bagikan langsung kepada pemilik email tersebut.'); form.reset(); refresh();
    } catch (error) {setMessage(error instanceof Error ? error.message : 'Akun belum berhasil ditambahkan.');}
    finally {setBusy(false);}
  }
  return <><section className="admin-panel"><div className="admin-panel-heading"><h2>Tambah pengelola</h2><ShieldCheck size={18}/></div><form className="admin-invite-form" onSubmit={invite}><label>Email<input name="email" type="email" maxLength={254} required placeholder="nama@email.com" disabled={busy}/></label><label>Peran<select name="role" defaultValue="admin" disabled={busy}><option value="admin">Admin</option><option value="superadmin">Superadmin</option></select></label><button className="admin-button admin-button-primary" disabled={busy}>{busy ? 'Memproses…' : 'Buat tautan aktivasi'}</button></form><p className="admin-panel-copy">Admin melihat statistik dan monitoring CCTV. Superadmin juga dapat membaca lokasi berizin dan mengatur akses. Tautan dibuat tanpa mengirim email otomatis.</p>{message && <p className="admin-form-message" role="status">{message}</p>}{activationUrl && <label className="admin-activation">Tautan aktivasi sekali pakai — bagikan secara privat<textarea readOnly value={activationUrl} onFocus={event => event.currentTarget.select()} rows={3}/></label>}</section>
    <section className="admin-panel"><div className="admin-panel-heading"><h2>Akun pengelola</h2><span className="admin-tag">{accounts.length} akun</span></div><div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Akun pengelola"><table><thead><tr><th>Email</th><th>Peran</th><th>Akses</th><th>Tindakan</th></tr></thead><tbody>{accounts.map(account => <tr key={account.user_id}><td>{account.email}{account.is_owner && <small className="admin-cell-subtitle">Pemilik utama</small>}</td><td><select aria-label={`Peran ${account.email}`} value={account.role} disabled={busy || account.is_owner || account.user_id === actorId} onChange={event => void update(account, {role: event.target.value})}><option value="admin">Admin</option><option value="superadmin">Superadmin</option></select></td><td><span className={`admin-status ${account.active ? 'admin-status-good' : ''}`}>{account.active ? 'Aktif' : 'Nonaktif'}</span></td><td><button type="button" className="admin-button" disabled={busy || account.is_owner || account.user_id === actorId} onClick={() => void update(account, {active: !account.active})}>{account.active ? 'Nonaktifkan' : 'Aktifkan'}</button></td></tr>)}</tbody></table></div></section>
    <section className="admin-panel"><div className="admin-panel-heading"><h2>Riwayat perubahan akses</h2><span className="admin-tag">30 terbaru</span></div>{audit.length ? <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Riwayat akses"><table><thead><tr><th>Waktu</th><th>Pengelola</th><th>Akun tujuan</th><th>Perubahan</th></tr></thead><tbody>{audit.map(item => <tr key={item.id}><td>{dateTime(item.created_at)}</td><td>{accounts.find(account => account.user_id === item.actor_id)?.email ?? 'Setup sistem'}</td><td>{item.target_email}</td><td>{item.action}</td></tr>)}</tbody></table></div> : <Empty text="Belum ada perubahan akses."/>}</section>
  </>;
}
