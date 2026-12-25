'use client';
import {CloudRain,ExternalLink,Info,RefreshCw,ShieldCheck,TriangleAlert,Wind,Droplets} from 'lucide-react';
import './weather-alerts.css';
import './camera-weather.css';
import {LocationRegionSelector} from './location-region-selector';
import type {AlertData,ForecastData,RadarData,WeatherAlert} from '@/lib/weather/types';
import {RAIN_PLAIN_LEVELS} from '@/lib/weather/plain-language';
import {useWeather,weatherTime} from './use-weather';
import {RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';

export function RegionSelector({district,village,onDistrict,onVillage}:{district:string;village:string;onDistrict:(code:string)=>void;onVillage:(code:string)=>void}){
  return <LocationRegionSelector district={district} village={village} onDistrict={onDistrict} onVillage={onVillage}/>;
}

function Retry({onRetry}:{onRetry:()=>void}){return <button className="weather-inline-button" type="button" onClick={onRetry}><RefreshCw size={14} aria-hidden="true"/>Coba lagi</button>;}
export function ForecastPanel({data,loading,error,onRetry}:{data:ForecastData|null;loading:boolean;error:string;onRetry:()=>void}){
  if(loading&&!data)return <p role="status" className="weather-muted">Memuat prakiraan BMKG…</p>;
  if(error||data?.meta.status==='unavailable')return <div role="status" className="weather-message"><p>{data?.meta.message||'Prakiraan BMKG belum dapat dimuat.'}</p><Retry onRetry={onRetry}/></div>;
  if(!data?.location)return <p className="weather-muted">Pilih desa untuk melihat prakiraan tiga hari. Suhu dan kondisi yang ditampilkan berlaku untuk desa pilihanmu.</p>;
  if(!data.slots.length)return <div className="weather-message" role="status"><p>Belum ada prakiraan untuk {data.location.village}. Coba muat kembali beberapa saat lagi.</p><Retry onRetry={onRetry}/></div>;
  const now=Date.now();
  const current=data.slots.find(slot=>Date.parse(slot.time)<=now&&now<Date.parse(slot.time)+3*3600000);
  const following=data.slots.filter(slot=>Date.parse(slot.time)>now);
  const shown=current?[current,...following]:following;
  const stale=data.meta.status==='stale'||!shown.length;
  return <div className="weather-forecast">
    <div className="weather-section-title"><div><h3>{data.location.village}</h3><p className="weather-muted">Kecamatan {data.location.district}</p></div><CloudRain size={28} aria-hidden="true"/></div>
    {stale&&<p className="weather-message" role="status">Prakiraan belum diperbarui. Perhatikan tanggal dan waktu berlakunya.</p>}
    {current&&!stale&&<div className="weather-current"><strong>{current.temperature===null?'—':`${current.temperature}°`}<small>C</small></strong><div><b>{current.description}</b><p>{weatherTime(current.time)} – {weatherTime(new Date(Date.parse(current.time)+3*3600000).toISOString())}</p><span><Droplets size={14} aria-hidden="true"/>{current.humidity===null?'—':`${current.humidity}%`}<Wind size={14} aria-hidden="true"/>{current.windSpeed===null?'—':`${current.windSpeed} km/jam`}{current.windDirection?` · ${current.windDirection}`:''}</span></div></div>}
    <p className="weather-muted">Prakiraan per tiga jam bersifat prediksi, bukan pengamatan langsung. Terbit {weatherTime(data.meta.sourceUpdatedAt,true)}.</p>
    <div className="weather-timeline" role="region" aria-label="Prakiraan tiga hari" tabIndex={0}>{(shown.length?shown:data.slots).map(slot=><article key={slot.time}><time dateTime={slot.time}>{weatherTime(slot.time,true)}</time><strong>{slot.temperature===null?'—':`${slot.temperature}°C`}</strong><span>{slot.description}</span><small>Kelembapan {slot.humidity===null?'—':`${slot.humidity}%`}</small><small>Angin {slot.windSpeed===null?'—':`${slot.windSpeed} km/jam`}{slot.windDirection?` · ${slot.windDirection}`:''}</small></article>)}</div>
    <a className="weather-source" href={data.meta.sourceUrl} target="_blank" rel="noopener noreferrer">Sumber: BMKG · Prakiraan cuaca<ExternalLink size={12} aria-hidden="true"/></a>
  </div>;
}

export function AlertPanel({data,loading,error,onRetry,cameraId,onChoose}:{data:AlertData|null;loading:boolean;error:string;onRetry:()=>void;cameraId?:number;onChoose?:(alert:WeatherAlert)=>void}){
  const now=Date.now();
  const active=data?.alerts.filter(alert=>Date.parse(alert.expiresAt)>now&&(cameraId===undefined||alert.cameraIds.includes(cameraId)))||[];
  const incomplete=!!error||!data||data.meta.status!=='available';
  return <section className="weather-alerts" aria-label="Peringatan dini BMKG"><div className="weather-section-title"><h3><TriangleAlert size={18} aria-hidden="true"/>Peringatan BMKG</h3>{data&&<span className="weather-pill">{incomplete?data.meta.status==='stale'?'Data terakhir':'Belum lengkap':`${active.length} ${active.some(alert=>Date.parse(alert.startsAt)>now)?'berlaku / terjadwal':'aktif'}`}</span>}</div>
    {loading&&!data?<p role="status" className="weather-muted">Memeriksa peringatan BMKG…</p>:<>
      {incomplete&&<div className="weather-message" role="status"><p>{data?.meta.message||'Peringatan BMKG belum dapat diperiksa. Ini tidak berarti tidak ada peringatan.'}</p><Retry onRetry={onRetry}/></div>}
      {!active.length&&!incomplete&&<div className="wx-alert-clear" role="status"><span className="wx-alert-clear-icon"><ShieldCheck size={26} aria-hidden="true"/></span><span className="wx-alert-verified"><i aria-hidden="true"/>Feed BMKG terhubung</span><h4>Belum ada peringatan aktif.</h4><p>{cameraId===undefined?'Pada pemeriksaan terakhir, feed BMKG tidak memuat peringatan aktif untuk Kabupaten Jombang.':'Belum ada poligon peringatan yang mencakup titik kamera pada data yang terbaca. Periksa juga wilayah Kabupaten Jombang.'}</p><span className="wx-alert-checked">Diperiksa {weatherTime(data?.meta.retrievedAt||null)}</span></div>}
      {active.map(alert=><article className="weather-alert" key={alert.id}><h4>{alert.headline}</h4><p className="weather-alert-period">{Date.parse(alert.startsAt)>now?'Mulai berlaku':'Berlaku'} {weatherTime(alert.startsAt,true)} sampai {weatherTime(alert.expiresAt,true)}</p><p>{alert.description}</p>{alert.instruction&&<p>{alert.instruction}</p>}{onChoose&&alert.polygons.length>0&&<button className="weather-inline-button" type="button" onClick={()=>onChoose(alert)}>Lihat wilayah peringatan</button>}<a className="weather-source" href={alert.sourceUrl} target="_blank" rel="noopener noreferrer">Buka peringatan asli BMKG<ExternalLink size={12} aria-hidden="true"/></a></article>)}
    </>}
    {data&&<><p className="weather-source">Sumber: BMKG · Feed {weatherTime(data.meta.sourceUpdatedAt,true)} · Diakses {weatherTime(data.meta.retrievedAt)}</p><a className="weather-source" href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber dan penjelasan peringatan BMKG<ExternalLink size={12} aria-hidden="true"/></a></>}
  </section>;
}

export function RadarPanel({active=true}:{active?:boolean}){
  const {data,error,loading,retry}=useWeather<RadarData>('/api/weather/bmkg-radar',60000,active);
  const pastFrames=(data?.frames||[]).filter(frame=>frame.kind==='past').sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
  const latest=pastFrames[0]||data?.frames?.[data.frames.length-1];
  const unavailable=!!error||data?.meta.status==='unavailable'||(!!data&&!data.enabled);
  const isStale=data?.meta.status==='stale';
  const pillState=unavailable?'off':isStale?'stale':'live';
  const isRainViewer=data?.meta.source==='RainViewer';
  const pillLabel=loading&&!data?'Menghubungkan…':unavailable?'Belum tersedia':isStale?'Data terakhir (cache)':isRainViewer?'Radar Live Aktif':'Satelit BMKG Aktif';

  return <section className="weather-radar" aria-label="Ringkasan pantauan hujan aktual Jombang">
    <div className="radar-availability" role="status" aria-live="polite">
      <div className="radar-live-head">
        <strong>{loading&&!data?'Memuat radar hujan terbaru…':unavailable?'Peta hujan belum tersedia':isRainViewer?'Pantauan Radar Cuaca Live':'Pantauan Satelit BMKG Himawari-9'}</strong>
        <span className="radar-live-pill" data-state={pillState}><i aria-hidden="true"/>{pillLabel}</span>
      </div>
      <p>
        {latest
          ?`Pantauan radar terbaru: ${weatherTime(latest.time,true)}${pastFrames.length?` · ${pastFrames.length} frame rekaman`:''}.`
          :'Waktu frame hujan belum tersedia.'}
      </p>
      {isStale&&<p className="weather-message">Menampilkan citra hujan terakhir yang tersimpan sementara upstream diperbarui. Perhatikan jam frame di atas.</p>}
      {unavailable&&<><p>Data radar hujan belum dapat dimuat. Tayangan CCTV tetap tersedia seperti biasa.</p><Retry onRetry={retry}/></>}
    </div>

    <div className="radar-honest-note" role="note">
      <Info size={16} aria-hidden="true"/>
      <p>
        Warna pada peta hujan berasal dari <strong>pantauan aktual Satelit BMKG Himawari-9</strong> (diperbarui tiap ~10 menit) sehingga jauh lebih akurat untuk melihat hujan yang sedang turun dibanding prakiraan. Tetap padukan dengan CCTV untuk kondisi jalan.
      </p>
    </div>

    <div className="radar-summary-legend">
      <h3>Arti 4 warna hujan (BMKG Himawari-9)</h3>
      <div className="radar-summary-gradient" style={{background:RAIN_PALETTE_GRADIENT}} aria-hidden="true"/>
      <ul className="radar-plain-list">
        {RAIN_PLAIN_LEVELS.map(item=>(
          <li className="radar-plain-item" key={item.id}>
            <i style={{background:item.color}} aria-hidden="true"/>
            <div className="radar-plain-copy">
              <strong>{item.label}</strong>
              <span>{item.summary} {item.tip}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>

    <details className="radar-summary-sources">
      <summary>Sumber data resmi</summary>
      <p>Sumber utama: 100% BMKG Inderaja Himawari-9 Potensi Hujan Jawa Timur dengan perlindungan cache otomatis. Cadangan darurat hanya aktif bila server citra BMKG sedang gangguan.</p>
      {data?.attribution&&<p>{data.attribution}</p>}
      <a href="https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Jatim.png" target="_blank" rel="noopener noreferrer">BMKG Inderaja Himawari-9</a> · <a href="https://stamet-juanda.bmkg.go.id/radar/" target="_blank" rel="noopener noreferrer">Radar WOFI BMKG Juanda</a>
    </details>
  </section>;
}
