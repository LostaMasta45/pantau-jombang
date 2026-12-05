import Link from 'next/link';
import {ArrowUpRight, Camera, ChartNoAxesCombined, Clock3, Users} from 'lucide-react';
import {formatCount} from '@/lib/analytics/presentation';
import type {AdminSummary, DailyStats} from '@/lib/analytics/types';

const reportDate = new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta'});
const average = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 2});
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}.00`;

function dateRange(daily: DailyStats[]) {
  const first = daily[0];
  const last = daily.at(-1);
  if (!first || !last) return '';
  return reportDate.formatRange(new Date(first.day + 'T00:00:00+07:00'), new Date(last.day + 'T00:00:00+07:00'));
}

export function VisitorReport({summary, days, opens, cameras, hours}: {
  summary: AdminSummary | null;
  days: number;
  opens: number | undefined;
  cameras: {id: number; name: string}[];
  hours: number[] | null | undefined;
}) {
  const daily = summary?.daily ?? [];
  const visitors = summary ? daily.reduce((total, day) => total + day.visitors, 0) : undefined;
  const visits = summary ? daily.reduce((total, day) => total + day.visits, 0) : undefined;
  const peak = daily.reduce((max, day) => Math.max(max, day.visitors), 1);
  const favorite = summary?.cameras.find(camera => camera.opens > 0);
  const cameraName = favorite && (cameras.find(camera => camera.id === favorite.cameraId)?.name ?? `Kamera ${favorite.cameraId}`);
  const peakOpens = hours ? Math.max(...hours) : 0;
  const peakHour = peakOpens > 0 && hours ? hours.indexOf(peakOpens) : null;

  return <section className="admin-visitor-report" aria-label="Cerita kunjungan Pantau Jombang">
    <div className="admin-mobile-report">
      <div className="admin-mobile-report-top">
        <h2>Jombang dalam pantauan</h2>
        <span className="admin-mobile-report-period">{days} hari</span>
      </div>
      <p className="admin-mobile-report-date">{dateRange(daily) || 'Menunggu data'} · WIB</p>
      <div className="admin-mobile-report-main">
        <div>
          <strong>{formatCount(visitors)}</strong>
          <span>Akumulasi pengunjung harian</span>
        </div>
        <Users size={23} aria-hidden="true"/>
      </div>
      {daily.length > 0 && <div className="admin-mobile-report-bars" aria-hidden="true">
        {daily.map(day => <span key={day.day} style={{height: `${Math.max(5, day.visitors / peak * 100)}%`}}/>)}
      </div>}
      <dl className="admin-mobile-report-stats">
        <div><dt><ChartNoAxesCombined size={15} aria-hidden="true"/> Kunjungan</dt><dd>{formatCount(visits)}</dd></div>
        <div><dt><Camera size={15} aria-hidden="true"/> Kamera dibuka</dt><dd>{formatCount(opens)}</dd></div>
      </dl>
      <p className="admin-mobile-report-note">Browser yang kembali di hari berbeda dihitung lagi.</p>
    </div>
    <div className="admin-report-insights">
      <section className="admin-report-insight">
        <div className="admin-report-insight-heading"><Clock3 size={16} aria-hidden="true"/><h2>Jam paling ramai</h2></div>
        {peakHour !== null && hours ? <>
          <p className="admin-report-hour">{hourLabel(peakHour)}–{hourLabel(peakHour + 1)} <small>WIB</small></p>
          <p className="admin-report-insight-note">Rata-rata {average.format(peakOpens / days)} pembukaan per hari pada jam ini.</p>
          <div className="admin-hour-bars" aria-hidden="true">
            {hours.map((value, hour) => <span key={hour} data-peak={hour === peakHour || undefined} style={{height: `${Math.max(5, value / peakOpens * 100)}%`}}/>)}
          </div>
          <div className="admin-hour-labels" aria-hidden="true"><span>00.00</span><span>06.00</span><span>12.00</span><span>18.00</span><span>24.00</span></div>
        </> : <p className="admin-report-insight-note">{hours === undefined ? 'Memuat pola pembukaan CCTV…' : hours ? 'Belum ada CCTV yang dibuka dalam periode ini.' : 'Data jam pembukaan belum tersedia.'}</p>}
      </section>
      <section className="admin-report-insight admin-report-favorite">
        <div className="admin-report-insight-heading"><Camera size={16} aria-hidden="true"/><h2>Kamera paling diminati</h2></div>
        {favorite ? <div className="admin-report-favorite-row"><span className="admin-report-rank">#1</span><div><p>{cameraName}</p><small>Dibuka {formatCount(favorite.opens)} kali</small></div><Link href={`/pantau?camera=${favorite.cameraId}`} target="_blank" rel="noopener noreferrer" aria-label={`Lihat ${cameraName}`}><ArrowUpRight size={19} aria-hidden="true"/></Link></div>
          : <p className="admin-report-insight-note">{summary ? 'Belum ada kamera yang dibuka dalam periode ini.' : 'Menunggu peringkat kamera.'}</p>}
      </section>
    </div>
  </section>;
}
