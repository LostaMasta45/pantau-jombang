'use client';
import {Cloud,CloudDrizzle,CloudFog,CloudLightning,CloudRain,CloudSun,Droplets,Satellite,Sun,Wind,Umbrella} from 'lucide-react';
import type {ForecastData} from '@/lib/weather/types';
import {weatherTime} from './use-weather';
import {WeatherLoading} from './weather-loading';

export function WeatherSymbol({code,size=30}:{code?:number|null;size?:number}){
  const Icon=code===0?Sun:code===1||code===2?CloudSun:code===45||code===48?CloudFog:code!==null&&code!==undefined&&code>=95?CloudLightning:code!==null&&code!==undefined&&code>=61?CloudRain:code!==null&&code!==undefined&&code>=51?CloudDrizzle:Cloud;
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true"/>;
}
export function PointForecast({data,loading,error,onRetry,selectedTime,onTime}:{data:ForecastData|null;loading:boolean;error:string;onRetry:()=>void;selectedTime:string|null;onTime:(time:string|null)=>void}){
  if(!data&&loading)return <WeatherLoading compact label="Mengambil prakiraan sekitar lokasi"/>;
  if(error||!data||data.meta.status==='unavailable')return <div className="wx-empty"><CloudRain size={26}/><h3>Prakiraan belum termuat</h3><p>{data?.meta.message||'Coba hubungkan kembali. Peta dan CCTV tetap bisa dibuka.'}</p><button className="weather-inline-button" onClick={onRetry}>Coba lagi</button></div>;
  const now=Date.now(),slots=data.slots.filter(slot=>Date.parse(slot.time)+3600000>now),first=slots[0];
  const chosen=(selectedTime?data.slots.find(slot=>slot.time===selectedTime):null)||data.current||first;
  if(!chosen)return <p className="weather-message">Belum ada prakiraan pada jam ini.</p>;
  const probability=chosen.rainChance??first?.rainChance;
  const sat=!selectedTime?data.satelliteRain:null;
  const satActive=!!sat&&(sat.level!=='none'||sat.nearbyLevel!=='none');
  const satLevel=sat?(sat.level!=='none'?sat.level:sat.nearbyLevel):'none';
  return <div className="wx-point-forecast" aria-busy={loading}><div className="wx-forecast-label"><span className="weather-eyebrow">LANGIT DI SEKITARMU</span><span>&deg;C &middot; WIB</span></div><div className="wx-forecast-hero"><div className="wx-forecast-temperature"><span>{chosen.temperature===null?'—':Math.round(chosen.temperature)}<sup>°</sup></span><div><b>{chosen.description}</b><p>{selectedTime?weatherTime(chosen.time,true):'Estimasi saat ini'}</p></div></div><span className="wx-weather-symbol"><WeatherSymbol code={chosen.weatherCode} size={48}/></span></div>
    {sat&&<div className="wx-satellite-rain" data-level={satLevel} data-active={satActive||undefined} role="status"><span className="wx-satellite-dot" aria-hidden="true"/><div className="wx-satellite-copy"><span className="wx-satellite-kicker"><Satellite size={12} aria-hidden="true"/>PANTAUAN SATELIT BMKG · {weatherTime(sat.observedAt)}</span><strong>{sat.label}</strong><p>{sat.detail}</p></div></div>}
    <div className="wx-weather-metrics"><div><Umbrella size={18}/><span>Peluang hujan<strong>{probability===null||probability===undefined?'—':`${Math.round(probability)}%`}</strong></span></div><div><Wind size={15}/><span>Angin<strong>{chosen.windSpeed===null?'—':`${chosen.windSpeed} km/jam`}</strong></span></div><div><Droplets size={15}/><span>Kelembapan<strong>{chosen.humidity===null?'—':`${chosen.humidity}%`}</strong></span></div></div>
    {data.meta.status==='stale'&&<p className="weather-message" role="status">{data.meta.message}</p>}
    <div className="wx-section-heading"><h3>Prakiraan per jam</h3>{selectedTime?<button type="button" onClick={()=>onTime(null)}>Saat ini</button>:<span>3 hari ke depan</span>}</div>
    <div className="wx-hourly" role="region" aria-label="Prakiraan cuaca per jam tiga hari" tabIndex={0}>{slots.map((slot,index)=><button type="button" key={slot.time} className="wx-hour" data-selected={selectedTime===slot.time||(!selectedTime&&index===0)} aria-pressed={selectedTime===slot.time||(!selectedTime&&index===0)} onClick={()=>onTime(slot.time)}><time dateTime={slot.time}>{index===0?'Jam ini':new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'}).format(new Date(slot.time))+'.00'}</time><WeatherSymbol code={slot.weatherCode} size={23}/><strong>{slot.temperature===null?'—':`${Math.round(slot.temperature)}°`}</strong><span>{slot.rainChance===null||slot.rainChance===undefined?'—':`${slot.rainChance}%`}</span><small>{new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',weekday:'short'}).format(new Date(slot.time))}</small></button>)}</div>
    <p className="wx-model-note">Pantauan awan hujan terkini berasal dari satelit <a href="https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Jatim.png" target="_blank" rel="noopener noreferrer">BMKG Himawari-9</a>. Suhu &amp; prakiraan per jam dari <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> · waktu model {weatherTime(data.meta.sourceUpdatedAt)}.</p>
  </div>;
}
