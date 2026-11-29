'use client';
import {useEffect, useState} from 'react';
import {PrivacyButton} from './visitor-analytics';
import {StatValue} from './analytics/stat-value';
import type {PublicStats} from '@/lib/analytics/types';
import styles from './public-visitor-stats.module.css';

export function PublicVisitorStats() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [unavailable, setUnavailable] = useState(false);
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
  }, []);
  const showOnlineDot = !unavailable && stats?.collection?.enabled === true && stats.online > 0;
  const status = unavailable
    ? stats ? 'Menampilkan data terakhir' : 'Statistik belum tersedia'
    : null;

  return <section className={styles.section} aria-labelledby="visitor-stats-title">
    <div className={styles.inner}>
      <h2 id="visitor-stats-title" className={styles.heading}>Statistik pengunjung</h2>
      <dl className={styles.metrics}>
        <div className={styles.metric}>
          <dt>Sedang online{showOnlineDot && <span className={styles.liveDot} aria-hidden="true"/>}</dt>
          <dd><StatValue value={stats?.online}/></dd>
        </div>
        <div className={styles.metric}>
          <dt>Pengunjung hari ini</dt>
          <dd><StatValue value={stats?.today}/></dd>
        </div>
      </dl>
      <footer className={styles.footer}>
        {status && <p role="status">{status}</p>}
        <PrivacyButton/>
      </footer>
    </div>
  </section>;
}
