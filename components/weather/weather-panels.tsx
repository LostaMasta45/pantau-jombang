'use client';
import {useId} from 'react';
import {CloudRain,ExternalLink,RefreshCw,ShieldCheck,TriangleAlert,Wind,Droplets} from 'lucide-react';
import './weather-alerts.css';
import {districts,villages} from '@/lib/weather/regions';
import type {AlertData,ForecastData,RadarData,WeatherAlert} from '@/lib/weather/types';
import {useWeather,weatherTime} from './use-weather';

export function RegionSelector({district,village,onDistrict,onVillage}:{district:string;village:string;onDistrict:(code:string)=>void;onVillage:(code:string)=>void}){
  const id=useId();
  return <div className="weather-region-fields"><label htmlFor={`${id}-district`}>Kecamatan<select id={`${id}-district`} value={district} onChange={event=>onDistrict(event.target.value)}>{districts.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label><label htmlFor={`${id}-village`}>Desa / kelurahan<select id={`${id}-village`} value={village} onChange={event=>onVillage(event.target.value)}><option value="">Pilih desa untuk prakiraan</option>{villages.filter(item=>item.district===district).map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label></div>;
}

function Retry({onRetry}:{onRetry:()=>void}){return <button className="weather-inline-button" type="button" onClick={onRetry}><RefreshCw size={14} aria-hidden="true"/>Coba lagi</button>;}
export function ForecastPanel({data,loading,error,onRetry}:{data:ForecastData|null;loading:boolean;error:string;onRetry:()=>void}){
  if(loading&&!data)return <p role="status" className="weather-muted">Memuat prakiraan BMKG…</p>;
  if(error||data?.meta.status==='unavailable')return <div role="status" className="weather-message"><p>{data?.meta.message||'Prakiraan BMKG belum dapat dimuat.'}</p><Retry onRetry={onRetry}/></div>;
  if(!data?.location)return <p className="weather-muted">Pilih desa untuk melihat prakiraan tiga hari. Suhu dan kondisi yang ditampilkan berlaku untuk desa pilihanmu.</p>;
  const now=Date.now();
  const current=data.slots.find(slot=>Date.parse(slot.time)<=now&&now<Date.parse(slot.time)+3*3600000);
  const following=data.slots.filter(slot=>Date.parse(slot.time)>now);
  const shown=current?[current,...following]:following;
  const stale=data.meta.status==='stale'||!shown.length;
  return <div className="weather-forecast">
    <div className="weather-section-title"><div><span className="weather-eyebrow">PRAKIRAAN DESA</span><h3>{data.location.village}</h3><p className="weather-muted">Kecamatan {data.location.district}</p></div><CloudRain size={28} aria-hidden="true"/></div>
    {stale&&<p className="weather-message" role="status">Prakiraan belum diperbarui. Perhatikan tanggal dan waktu berlakunya.</p>}
    {current&&!stale&&<div className="weather-current"><strong>{current.temperature===null?'—':`${current.temperature}°`}<small>C</small></strong><div><b>{current.description}</b><p>{weatherTime(current.time)} – {weatherTime(new Date(Date.parse(current.time)+3*3600000).toISOString())}</p><span><Droplets size={14} aria-hidden="true"/>{current.humidity===null?'—':`${current.humidity}%`}<Wind size={14} aria-hidden="true"/>{current.windSpeed===null?'—':`${current.windSpeed} km/jam`}{current.windDirection?` · ${current.windDirection}`:''}</span></div></div>}
    <p className="weather-muted">Prakiraan per tiga jam, bukan pengamatan langsung. Terbit {weatherTime(data.meta.sourceUpdatedAt,true)}.</p>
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
      {active.map(alert=><article className="weather-alert" key={alert.id}><h4>{alert.headline}</h4><p className="weather-alert-period">{Date.parse(alert.startsAt)>now?'Mulai berlaku':'Berlaku'} {weatherTime(alert.startsAt,true)} sampai {weatherTime(alert.expiresAt,true)}</p><p>{alert.description}</p>{alert.instruction&&<p>{alert.instruction}</p>}{onChoose&&alert.polygons.length>0&&<button className="weather-inline-button" type="button" onClick={()=>onChoose(alert)}>Lihat wilayah dan CCTV terkait</button>}<a className="weather-source" href={alert.sourceUrl} target="_blank" rel="noopener noreferrer">Buka peringatan asli BMKG<ExternalLink size={12} aria-hidden="true"/></a></article>)}
    </>}
    {data&&<><p className="weather-source">Sumber: BMKG · Feed {weatherTime(data.meta.sourceUpdatedAt,true)} · Diakses {weatherTime(data.meta.retrievedAt)}</p><a className="weather-source" href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber dan penjelasan peringatan BMKG<ExternalLink size={12} aria-hidden="true"/></a></>}
  </section>;
}

export function RadarPanel({active=true}:{active?:boolean}){
  const {data,error,loading,retry}=useWeather<RadarData>('/api/weather/radar',60000,active);
  return <section className="weather-radar" aria-label="Peta estimasi hujan"><span className="weather-eyebrow">ESTIMASI HUJAN JOMBANG</span><h3><CloudRain size={22} aria-hidden="true"/>{data?.enabled?'Peta hujan bergerak tersedia':'Peta estimasi hujan'}</h3><p>{loading&&!data?'Menghubungkan ke LibreWXR?':error||data?.meta.status==='unavailable'?'Peta estimasi hujan belum dapat dimuat. Prakiraan dan CCTV tetap tersedia.':`${data?.frames.length||0} frame riwayat dan prakiraan pendek dari LibreWXR. Buka halaman Cuaca untuk memutar dan memilih waktu.`}</p>{(error||data?.meta.status==='unavailable')&&<Retry onRetry={retry}/>}<a className="weather-action" href="/cuaca?radar=1">Buka peta Cuaca Jombang<ExternalLink size={16} aria-hidden="true"/></a><p className="weather-muted">Estimasi satelit/model. Area kosong belum memastikan tidak hujan. Waktu frame dan prakiraan ditampilkan terpisah.</p><a className="weather-source" href="https://librewxr.net/" target="_blank" rel="noopener noreferrer">LibreWXR ? NOAA / Open-Meteo<ExternalLink size={12}/></a></section>;
}
