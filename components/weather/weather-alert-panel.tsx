'use client';

import {
  Clock3,
  ExternalLink,
  Info,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import type {AlertData,WeatherAlert} from '@/lib/weather/types';
import {extractAlertSummary,type AlertImpact} from '@/lib/weather/plain-language';
import {weatherTime} from './use-weather';
import './weather-alert-panel.css';

function Retry({onRetry}:{onRetry:()=>void}){
  return <button className="weather-inline-button" type="button" onClick={onRetry}><RefreshCw size={14} aria-hidden="true"/>Coba lagi</button>;
}

export function AlertPanel({
  data,
  loading,
  error,
  onRetry,
  onChoose,
  alertImpact,
  locationLabel,
}:{
  data:AlertData|null;
  loading:boolean;
  error:string;
  onRetry:()=>void;
  onChoose?:(alert:WeatherAlert)=>void;
  alertImpact:AlertImpact;
  locationLabel:string;
}){
  const now=Date.now();
  const active=data?.alerts.filter(alert=>Date.parse(alert.expiresAt)>now)||[];
  const incomplete=!!error||!data||data.meta.status!=='available';

  return (
    <section className="weather-alerts tc-alerts" aria-label="Peringatan dini BMKG">
      <div className="weather-section-title">
        <h3><TriangleAlert size={18} aria-hidden="true"/>Peringatan Dini BMKG</h3>
        {data&&(
          <span className="tc-alert-count-pill" data-impact={incomplete?'unknown':alertImpact.status}>
            {incomplete
              ?data.meta.status==='stale'?'Data terakhir':'Belum lengkap'
              :active.length?`${active.length} aktif`:'Aman'}
          </span>
        )}
      </div>

      <div className="tc-alert-disclaimer" role="note">
        <Info size={16} aria-hidden="true"/>
        <div>
          <strong>Bersifat prediksi &amp; potensi cuaca ekstrem</strong>
          <p>
            Peringatan dini BMKG adalah imbauan kewaspadaan dini yang besar kemungkinan dapat berbeda atau tidak merata di setiap titik. Cek warna peta <b>Satelit BMKG Himawari-9</b> &amp; <b>CCTV</b> untuk memastikan hujan nyata.
          </p>
        </div>
      </div>

      {loading&&!data?(
        <p role="status" className="weather-muted">Memeriksa peringatan resmi BMKG…</p>
      ):(
        <>
          {incomplete&&(
            <div className="weather-message" role="status">
              <p>{data?.meta.message||'Peringatan BMKG belum dapat diperiksa. Ini tidak berarti tidak ada peringatan.'}</p>
              <Retry onRetry={onRetry}/>
            </div>
          )}

          {!active.length&&!incomplete&&(
            <div className="wx-alert-clear tc-alert-clear" role="status">
              <span className="wx-alert-clear-icon"><ShieldCheck size={26} aria-hidden="true"/></span>
              <span className="wx-alert-verified"><i aria-hidden="true"/>Terhubung langsung ke BMKG</span>
              <h4>Aman — Belum ada peringatan aktif di Jombang.</h4>
              <p>Pada pemeriksaan terakhir, BMKG tidak mengeluarkan peringatan potensi cuaca ekstrem untuk wilayah <strong>{locationLabel}</strong> maupun Kabupaten Jombang.</p>
              <span className="wx-alert-checked">Terakhir diperiksa {weatherTime(data?.meta.retrievedAt||null)}</span>
            </div>
          )}

          {active.length>0&&(
            <div className="tc-impact-banner" data-impact={alertImpact.status} role="status">
              <span className="tc-impact-icon" aria-hidden="true">
                {alertImpact.status==='inside'?<ShieldAlert size={22}/>:<TriangleAlert size={22}/>}
              </span>
              <div>
                <strong>
                  {alertImpact.status==='inside'
                    ?`Lokasimu (${locationLabel}) masuk zona potensi peringatan BMKG`
                    :`Titik ${locationLabel} di luar poligon, tapi sebagian Jombang masuk potensi`}
                </strong>
                <p>
                  {alertImpact.status==='inside'
                    ?'Ini adalah peringatan potensi (prediksi) hujan lebat, petir, atau angin kencang. Tetap waspada dan cocokkan dengan warna hujan satelit di peta.'
                    :'Tetap perhatikan pergerakan awan hujan di peta satelit jika hendak bepergian ke kecamatan lain.'}
                </p>
              </div>
            </div>
          )}

          {active.map(alert=>{
            const isInside=alertImpact.insideAlerts.some(item=>item.id===alert.id);
            const {summary,areaDetails}=extractAlertSummary(alert.description);
            const scheduled=Date.parse(alert.startsAt)>now;
            return (
              <article className="tc-alert-card" data-inside={isInside} key={alert.id}>
                <div className="tc-alert-card-badges">
                  <span className="tc-alert-time-badge">
                    <Clock3 size={13} aria-hidden="true"/>
                    {scheduled?'Mulai':'Berlaku'} {weatherTime(alert.startsAt)} – {weatherTime(alert.expiresAt)}
                  </span>
                  <span className="tc-alert-pred-badge">Prediksi BMKG</span>
                  {isInside&&<span className="tc-alert-hit-badge">Mencakup lokasimu</span>}
                </div>

                <h4>{alert.headline}</h4>
                <p className="tc-alert-summary">{summary}</p>

                {alert.instruction&&(
                  <div className="tc-alert-safety">
                    <strong>Saran keselamatan</strong>
                    <p>{alert.instruction}</p>
                  </div>
                )}

                {areaDetails&&(
                  <details className="tc-alert-areas">
                    <summary>Lihat daftar wilayah terdampak</summary>
                    <p>{areaDetails}</p>
                  </details>
                )}

                <div className="tc-alert-actions">
                  {onChoose&&alert.polygons.length>0&&(
                    <button className="tc-alert-map-btn" type="button" onClick={()=>onChoose(alert)}>
                      <MapPin size={15} aria-hidden="true"/>
                      Lihat zona di peta
                    </button>
                  )}
                  <a className="tc-alert-official-link" href={alert.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Rilis resmi BMKG <ExternalLink size={13} aria-hidden="true"/>
                  </a>
                </div>
              </article>
            );
          })}
        </>
      )}

      {data&&(
        <div className="tc-alert-foot">
          <p className="weather-source">Sumber: BMKG Nowcast CAP · Pembaruan {weatherTime(data.meta.sourceUpdatedAt,true)}</p>
          <a className="weather-source" href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">
            Tentang peringatan dini BMKG <ExternalLink size={12} aria-hidden="true"/>
          </a>
        </div>
      )}
    </section>
  );
}
