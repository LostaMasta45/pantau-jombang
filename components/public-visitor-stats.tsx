'use client';
import {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {Clock3, Database, Fingerprint, Pause, Radio, RefreshCw, ShieldCheck, TrendingUp} from 'lucide-react';
import {PrivacyButton} from './visitor-analytics';
import {StatValue} from './analytics/stat-value';
import {collectionDescription, collectionLabel, formatStatsTime} from '@/lib/analytics/presentation';
import type {PublicStats} from '@/lib/analytics/types';
import styles from './public-visitor-stats.module.css';

export function PublicVisitorStats() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let alive = true; let inflight = false;
    const abort = new AbortController();
    const update = async () => {
      if (document.hidden || inflight) return;
      inflight = true;
      try {
        const response = await fetch('/api/stats/public', {signal: AbortSignal.any([abort.signal, AbortSignal.timeout(8000)])});
        if (!response.ok) throw new Error();
        const data: PublicStats = await response.json();
        if (alive) {setStats(data); setUnavailable(false);}
      } catch {if (alive) setUnavailable(true);}
      finally {inflight = false;}
    };
    void update();
    const timer = setInterval(() => void update(), 30000);
    document.addEventListener('visibilitychange', update);
    return () => {alive = false; abort.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', update);};
  }, [refresh]);
  const active = stats?.collection?.enabled === true && !unavailable;
  const StatusIcon = active ? Radio : Pause;
  return <section className={styles.section} aria-labelledby="visitor-stats-title">
    <div className={styles.inner}>
      <header className={styles.heading}>
        <div><span className={styles.eyebrow}><span/> JEJAK KUNJUNGAN</span><h2 id="visitor-stats-title">Yang dekat dengan <em>Jombang.</em></h2><p>Aktivitas pengunjung situs, dalam angka yang apa adanya.</p></div>
        <span className={`${styles.status} ${active ? styles.active : ''}`}><StatusIcon size={14} aria-hidden="true"/>{unavailable ? 'Pembaruan tertunda' : collectionLabel(stats?.collection)}</span>
      </header>
      <div className={styles.metrics}>
        <motion.article className={`${styles.metric} ${styles.online}`} initial={{opacity: 0}} whileInView={{opacity: 1}} viewport={{once: true, amount: .15}} transition={{duration: .25}}><div className={styles.metricTop}><span>Sedang online</span><Radio size={19} aria-hidden="true"/></div><strong><StatValue value={stats?.online}/></strong><p>Browser aktif dalam 90 detik terakhir</p><span className={styles.metricFoot}><span className={active ? styles.liveDot : styles.pausedDot}/>{active ? 'Diperbarui berkala' : 'Snapshot data tersimpan'}</span></motion.article>
        <motion.article className={styles.metric} initial={{opacity: 0}} whileInView={{opacity: 1}} viewport={{once: true, amount: .15}} transition={{duration: .25, delay: .05}}><div className={styles.metricTop}><span>Pengunjung hari ini</span><Fingerprint size={19} aria-hidden="true"/></div><strong><StatValue value={stats?.today}/></strong><p>Browser unik, dihitung menurut hari WIB</p><span className={styles.metricFoot}><Clock3 size={13} aria-hidden="true"/> Satu browser, satu hitungan per hari</span></motion.article>
        <motion.article className={styles.metric} initial={{opacity: 0}} whileInView={{opacity: 1}} viewport={{once: true, amount: .15}} transition={{duration: .25, delay: .1}}><div className={styles.metricTop}><span>Total kunjungan</span><TrendingUp size={19} aria-hidden="true"/></div><strong><StatValue value={stats?.visits}/></strong><p>Akumulasi sesi sejak pencatatan dimulai</p><span className={styles.metricFoot}><Database size={13} aria-hidden="true"/>{stats?.startedAt ? `Sejak ${new Date(stats.startedAt).toLocaleDateString('id-ID', {timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric'})}` : stats ? 'Belum ada kunjungan tercatat' : 'Menunggu data'}</span></motion.article>
      </div>
      <div className={styles.source}>
        <div role="status"><span className={styles.sourceIcon}><Database size={15} aria-hidden="true"/></span><p><strong>{unavailable ? stats ? 'Menampilkan data terakhir' : 'Data belum tersedia' : stats ? `Dibaca ${formatStatsTime(stats.updatedAt)}` : 'Mengambil statistik…'}</strong><span>{unavailable ? 'Koneksi belum berhasil. Angka terakhir tidak diganti dengan angka perkiraan.' : collectionDescription(stats?.collection)}</span></p></div>
        <button type="button" onClick={() => setRefresh(value => value+1)} aria-label="Perbarui statistik pengunjung"><RefreshCw size={15} aria-hidden="true"/>Perbarui</button>
      </div>
      <details className={styles.explanation}>
        <summary>Bagaimana angka ini dihitung?<span aria-hidden="true">+</span></summary>
        <div className={styles.definitions}><p><strong>Browser, bukan identitas.</strong>Beberapa tab pada browser yang sama memakai satu ID acak. Perangkat berbeda atau cookie yang dihapus dapat dihitung lagi.</p><p><strong>Sesi punya jeda.</strong>Kunjungan baru dimulai setelah tidak aktif selama 30 menit. Online adalah estimasi dari sinyal aktivitas, bukan kehadiran manusia yang pasti.</p><p><strong>Privasi tetap milikmu.</strong>Lokasi hanya dibagikan setelah persetujuan. Angka publik ini berupa agregat dan tidak menampilkan ID maupun lokasi pengunjung.</p></div>
      </details>
      <footer className={styles.footer}><span><ShieldCheck size={14} aria-hidden="true"/> Estimasi berdasarkan aktivitas browser</span><PrivacyButton/></footer>
    </div>
  </section>;
}
