'use client';

import {useState} from 'react';
import Link from 'next/link';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {Activity as ActivityIcon, ArrowRight, ArrowUpRight, BarChart3, Clock3, Database, Fingerprint, Globe2, MapPin, Pause, Radio, ShieldCheck, Users} from 'lucide-react';
import {StatValue} from '@/components/analytics/stat-value';
import {collectionDescription, collectionLabel, formatCount, formatStatsTime} from '@/lib/analytics/presentation';
import type {Activity, DailyStats, PublicStats, VisitorLocation} from '@/lib/analytics/types';
import styles from './visitor-insights.module.css';

export function AnalyticsHealth({stats, stale}: {stats: PublicStats | undefined; stale: boolean}) {
  const active = stats?.collection?.enabled === true && !stale;
  return <section className={`${styles.health} ${active ? styles.healthActive : ''}`} aria-label="Sumber dan status data pengunjung">
    <div className={styles.healthMain}><span className={styles.healthIcon}>{active ? <Radio size={20}/> : <Pause size={20}/>}</span><div><h2>{stale ? 'Pembaruan tertunda' : collectionLabel(stats?.collection)}</h2><p>{stale ? 'Data terakhir tetap ditampilkan. Waktu pembacaan di bawah tidak berubah sampai permintaan berhasil.' : collectionDescription(stats?.collection)}</p></div></div>
    <div className={styles.provenance}><span><Database size={13} aria-hidden="true"/> {stats ? 'Sumber: Supabase' : 'Menunggu database'}</span><span><Clock3 size={13} aria-hidden="true"/> {formatStatsTime(stats?.updatedAt)}</span></div>
    <details className={styles.verify}><summary>Bagaimana memastikan ini data nyata?<ArrowRight size={14} aria-hidden="true"/></summary><div><p>Angka berasal dari event yang tersimpan, tanpa data contoh. Nol berarti belum ada aktivitas tercatat pada periode itu.</p><ol><li>Pastikan status di atas <strong>Pencatatan aktif</strong> pada situs produksi. Localhost dan versi pratinjau tidak dicatat.</li><li>Buka halaman publik dari browser lain, lalu tunggu 30–60 detik. Satu browser baru dapat menambah pengunjung hari ini dan kunjungan.</li><li>Refresh pada browser yang sama tidak menambah pengunjung unik hari itu. Kunjungan baru dimulai setelah tidak aktif 30 menit.</li><li>Tutup halaman publik. Setelah 90 detik tanpa aktivitas dan jeda pembaruan berikutnya, angka online berkurang.</li></ol><div className={styles.verifyLinks}><a href="/api/stats/public" target="_blank" rel="noopener noreferrer">Lihat angka agregat dari API <ArrowUpRight size={14}/></a><Link href="/privasi">Definisi & privasi <ArrowUpRight size={14}/></Link></div><p className={styles.verifyHint}>Untuk pengecekan teknis: Network → /api/analytics/config harus mengembalikan enabled: true, lalu POST /api/analytics/events berstatus 200. Endpoint publik dapat tertinggal hingga sekitar satu menit karena cache dan polling.</p></div></details>
  </section>;
}

const series = [{id: 'visitors', label: 'Pengunjung'}, {id: 'visits', label: 'Kunjungan'}, {id: 'pageviews', label: 'Halaman'}] as const;
type Series = typeof series[number]['id'];
const shortDate = (value: string) => new Date(value+'T00:00:00+07:00').toLocaleDateString('id-ID', {timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short'});

export function VisitorChart({daily}: {daily: DailyStats[]}) {
  const [metric, setMetric] = useState<Series>('visitors');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const selected = daily.find(day => day.day === selectedDay) ?? daily[daily.length-1];
  const max = Math.max(1, ...daily.map(day => day[metric]));
  const total = daily.reduce((sum, day) => sum+day[metric], 0);
  const hasData = daily.some(day => day[metric] > 0);
  return <MotionConfig reducedMotion="user"><section className={`admin-panel ${styles.chartPanel}`} aria-labelledby="visitor-chart-title">
    <header className={styles.panelHeading}><div><span className={styles.eyebrow}>RITME KUNJUNGAN</span><h2 id="visitor-chart-title">Jejak aktivitas harian</h2></div><span className={styles.period}><Clock3 size={12} aria-hidden="true"/>{daily.length} hari · WIB</span></header>
    <div className={styles.chartToolbar}><div className={styles.series} role="group" aria-label="Jenis metrik grafik">{series.map(item => <button key={item.id} type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>{metric === item.id && <motion.span className={styles.seriesIndicator} layoutId="visitor-chart-metric" initial={false} transition={{duration: .2, ease: [.23, 1, .32, 1]}}/>}<span className={styles.seriesText}>{item.label}</span></button>)}</div><div className={styles.chartTotal}><strong><StatValue value={total}/></strong><span>{metric === 'visitors' ? 'total browser-hari' : metric === 'visits' ? 'kunjungan pada periode' : 'halaman pada periode'}</span></div></div>
    <p className={styles.chartHelp}>{metric === 'visitors' ? 'Browser yang sama dapat dihitung sekali pada tiap hari berbeda.' : metric === 'visits' ? 'Sesi baru setelah tidak aktif selama 30 menit.' : 'Setiap pembukaan halaman publik yang berhasil dicatat.'}</p>
    <div className={styles.chart}>
      <div className={styles.yAxis} aria-hidden="true"><span>{hasData ? formatCount(max) : '—'}</span><span>{hasData ? formatCount(max/2) : '—'}</span><span>0</span></div>
      <div className={styles.plot}>
        <div className={styles.gridLines} aria-hidden="true"><span/><span/><span/></div>
        <motion.div key={metric} className={styles.bars} initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: .2}}>{daily.map((day, index) => <button type="button" key={day.day} className={styles.barColumn} aria-pressed={day.day === selected?.day} aria-label={`${shortDate(day.day)}: ${formatCount(day[metric])} ${series.find(item => item.id === metric)?.label.toLowerCase()}`} onClick={() => setSelectedDay(day.day)}>
          <span className={styles.barTrack}><span className={styles.bar} style={{height: `${day[metric]/max*100}%`}}/></span><span className={styles.day}>{daily.length<=7 || index%5===0 || index===daily.length-1 ? day.day.slice(8) : '·'}</span>
        </button>)}</motion.div>
        {!hasData && <div className={styles.chartEmpty}><BarChart3 size={22} aria-hidden="true"/><strong>Belum ada aktivitas tercatat</strong><span>Grafik akan mengikuti data pengunjung yang masuk.</span></div>}
      </div>
    </div>
    {selected && <><label className={styles.dayPicker}>Lihat tanggal<select value={selected.day} onChange={event => setSelectedDay(event.target.value)}>{daily.map(day => <option key={day.day} value={day.day}>{shortDate(day.day)}</option>)}</select></label><div className={styles.selectedDay}><span>{shortDate(selected.day)}<small>Rincian hari terpilih</small></span><div><strong>{formatCount(selected.visitors)}</strong><small>pengunjung</small></div><div><strong>{formatCount(selected.visits)}</strong><small>kunjungan</small></div><div><strong>{formatCount(selected.pageviews)}</strong><small>halaman</small></div></div></>}
    <details className="admin-details"><summary>Lihat tabel angka harian</summary><div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Statistik harian"><table><thead><tr><th>Tanggal WIB</th><th>Pengunjung</th><th>Kunjungan</th><th>Halaman dibuka</th></tr></thead><tbody>{daily.map(day => <tr key={day.day}><td>{shortDate(day.day)}</td><td>{formatCount(day.visitors)}</td><td>{formatCount(day.visits)}</td><td>{formatCount(day.pageviews)}</td></tr>)}</tbody></table></div></details>
  </section></MotionConfig>;
}

export function VisitorActivity({activity, cameras, online}: {activity: Activity[]; cameras: {id: number; name: string}[]; online: number}) {
  const atHome = activity.filter(item => item.path === '/').length;
  const explorer = activity.filter(item => item.path === '/pantau').length;
  const playing = activity.filter(item => item.status === 'connected').length;
  const statusText: Record<string, string> = {connecting: 'Menghubungkan', connected: 'Menonton', unavailable: 'Koneksi terganggu', paused: 'Dijeda'};
  return <section className={`admin-panel ${styles.activityPanel}`} aria-labelledby="active-visitor-title">
    <header className={styles.panelHeading}><div><span className={styles.eyebrow}>AKTIVITAS TERKINI</span><h2 id="active-visitor-title">Pengunjung aktif</h2></div><span className={styles.period}>Maks. 50 terbaru</span></header>
    <div className={styles.activitySummary}><div><Globe2 size={16} aria-hidden="true"/><strong>{formatCount(atHome)}</strong><span>di beranda</span></div><div><MapPin size={16} aria-hidden="true"/><strong>{formatCount(explorer)}</strong><span>di penjelajah</span></div><div><ActivityIcon size={16} aria-hidden="true"/><strong>{formatCount(playing)}</strong><span>menonton CCTV</span></div></div>
    {online>activity.length && <p className={styles.chartHelp}>Ringkasan di atas hanya untuk {activity.length} browser yang ditampilkan, dari {formatCount(online)} online.</p>}
    {activity.length ? <ul className={styles.activityList}>
      <AnimatePresence initial={false}>{activity.map(item => <motion.li key={item.visitor} initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} transition={{duration: .2}}>
        <span className={styles.avatar}><Fingerprint size={19} aria-hidden="true"/></span><div className={styles.visitorIdentity}><strong>Browser #{item.visitor}</strong><span>{item.path === '/' ? 'Beranda' : 'Penjelajah'}{item.cameraId ? ` · ${cameras.find(camera => camera.id===item.cameraId)?.name ?? `Kamera ${item.cameraId}`}` : ''}</span></div><span className={`${styles.activityState} ${item.status === 'connected' ? styles.watching : ''}`}><span/>{item.status ? statusText[item.status] : 'Menjelajah'}</span><time dateTime={item.lastSeen}>{formatStatsTime(item.lastSeen)}</time>
      </motion.li>)}</AnimatePresence>
    </ul> : <div className={styles.activityEmpty}><span><Users size={27} aria-hidden="true"/></span><h3>Ruang ini sedang tenang.</h3><p>Belum ada browser aktif dalam 90 detik terakhir. Aktivitas nyata akan muncul di sini setelah pencatatan aktif dan halaman publik dibuka.</p><Link href="/" target="_blank" rel="noopener noreferrer">Buka halaman publik <ArrowUpRight size={14}/></Link></div>}
    <p className={styles.activityPrivacy}><ShieldCheck size={14} aria-hidden="true"/> ID browser acak. Tampilan ini tidak menunjukkan nama atau identitas pribadi.</p>
  </section>;
}

export function VisitorLocationSummary({locations}: {locations: VisitorLocation[]}) {
  const online = locations.filter(point => point.online).length;
  return <div className={styles.geoSummary}>
    <div><span><MapPin size={17} aria-hidden="true"/> Area dibagikan</span><strong><StatValue value={locations.length}/></strong><small>Dalam 24 jam terakhir, maks. 1.000 terbaru</small></div>
    <div><span><Radio size={17} aria-hidden="true"/> Masih online</span><strong><StatValue value={online}/></strong><small>Dari pengunjung yang membagikan lokasi</small></div>
    <p><ShieldCheck size={18} aria-hidden="true"/><span><strong>Persetujuan lebih dulu.</strong>Lokasi adalah area perkiraan, bukan titik GPS presisi. Browser yang tidak berbagi lokasi tetap masuk statistik umum.</span></p>
  </div>;
}
