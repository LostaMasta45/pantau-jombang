'use client';

import {useEffect,useMemo,useRef,useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  Info,
  Satellite,
  ShieldAlert,
  Sun,
  Wind,
} from 'lucide-react';
import type {ForecastData} from '@/lib/weather/types';
import {
  bmkgDescriptionToWeatherCode,
  describeHumidityPlain,
  describeSatelliteRainShort,
  describeWindDirectionPlain,
  describeWindPlain,
  groupHourlyByDay,
  isRainyWeatherDescription,
  summarizeWeatherForHumans,
  type AlertImpact,
} from '@/lib/weather/plain-language';
import {WeatherLoading} from '@/components/weather/weather-loading';
import {weatherTime} from './use-weather';

export function WeatherSymbol({code,description,size=30}:{code?:number|null;description?:string;size?:number}){
  const resolved=code??(description?bmkgDescriptionToWeatherCode(description):null);
  const Icon=resolved===0?Sun:resolved===1||resolved===2?CloudSun:resolved===45||resolved===48?CloudFog:resolved!==null&&resolved>=95?CloudLightning:resolved!==null&&resolved>=61?CloudRain:resolved!==null&&resolved>=51?CloudDrizzle:Cloud;
  return <Icon size={size} strokeWidth={1.6} aria-hidden="true"/>;
}

export function PointForecast({
  data,
  loading,
  error,
  onRetry,
  selectedTime,
  onTime,
  alertImpact,
  onOpenAlerts,
}:{
  data:ForecastData|null;
  loading:boolean;
  error:string;
  onRetry:()=>void;
  selectedTime:string|null;
  onTime:(time:string|null)=>void;
  alertImpact:AlertImpact;
  onOpenAlerts:()=>void;
}){
  const [selectedDayKey,setSelectedDayKey]=useState('');
  const hourlyRef=useRef<HTMLDivElement>(null);

  const now=Date.now();
  const intervalMs=(data?.intervalMinutes??180)*60000;
  const upcomingSlots=useMemo(
    ()=>(data?.slots||[]).filter(slot=>Date.parse(slot.time)+intervalMs>now),
    [data?.slots,intervalMs,now],
  );
  const dayGroups=useMemo(()=>groupHourlyByDay(upcomingSlots,now),[upcomingSlots,now]);
  const activeDay=dayGroups.find(day=>day.key===selectedDayKey)||dayGroups[0]||null;

  useEffect(()=>{
    if(!dayGroups.length)return;
    if(!dayGroups.some(day=>day.key===selectedDayKey))setSelectedDayKey(dayGroups[0].key);
  },[dayGroups,selectedDayKey]);

  if(!data&&loading)return <WeatherLoading compact label="Mengambil data resmi BMKG & satelit Himawari-9"/>;
  if(error||!data||data.meta.status==='unavailable'){
    return <div className="wx-empty"><CloudRain size={28}/><h3>Cuaca belum termuat</h3><p>{data?.meta.message||'Coba muat ulang sebentar. Peta satelit dan CCTV tetap bisa dibuka.'}</p><button type="button" className="weather-inline-button" onClick={onRetry}>Coba lagi</button></div>;
  }

  const first=upcomingSlots[0];
  const chosen=(selectedTime?data.slots.find(slot=>slot.time===selectedTime):null)||data.current||first;
  if(!chosen)return <p className="weather-message">Belum ada prakiraan BMKG pada jam ini.</p>;

  const isBmkg=data.meta.source==='BMKG';
  const sat=!selectedTime?data.satelliteRain:null;
  const satActive=!!sat&&(sat.level!=='none'||sat.nearbyLevel!=='none');
  const satLevel=sat?(sat.level!=='none'?sat.level:sat.nearbyLevel):'none';
  const satShort=describeSatelliteRainShort(data.satelliteRain,loading);
  const liveTagText=sat?.source==='Radar Cuaca Live'?'LIVE RADAR':'LIVE SATELIT';

  const summary=summarizeWeatherForHumans({
    current:chosen,
    satelliteRain:sat,
    upcomingSlots,
    alertImpact,
    now,
  });

  const windDirText=describeWindDirectionPlain(chosen.windDirection);
  const windSub=[describeWindPlain(chosen.windSpeed),windDirText?`dari ${windDirText}`:''].filter(Boolean).join(' · ');

  function scrollHourly(direction:-1|1){
    hourlyRef.current?.scrollBy({left:direction*220,behavior:'smooth'});
  }

  return (
    <div className="wx-point-forecast tc-point-forecast" aria-busy={loading}>
      <div className="tc-hero-card" data-tone={summary.tone}>
        <div className="tc-hero-top">
          <span className="tc-status-badge" data-tone={summary.tone}>
            <i style={{background:summary.rainColor}} aria-hidden="true"/>
            <span>{summary.badgeText}</span>
          </span>
          <span className="tc-hero-unit">
            {summary.isSatelliteLive?liveTagText:'BMKG'} · WIB
          </span>
        </div>

        <div className="tc-hero-main">
          <div className="tc-hero-temp">
            <span className="tc-temp-value">
              {chosen.temperature===null?'—':Math.round(chosen.temperature)}<sup>°</sup>
            </span>
            <div className="tc-temp-meta">
              <b>{chosen.description}</b>
              <p>
                {selectedTime
                  ?`Prediksi ${isBmkg?'BMKG':'model'} · ${weatherTime(chosen.time,true)}`
                  :`Prakiraan ${isBmkg?'BMKG':'model'} (hanya prediksi)`}
              </p>
            </div>
          </div>
          <span className="tc-hero-icon" data-tone={summary.tone}>
            <WeatherSymbol code={chosen.weatherCode} description={chosen.description} size={42}/>
          </span>
        </div>

        <div className="tc-human-summary" role="status">
          <strong>{summary.headline}</strong>
          <p>{summary.advice}</p>
        </div>

        {alertImpact.status!=='clear'&&(
          <button type="button" className="tc-hero-alert-link" data-inside={alertImpact.status==='inside'} onClick={onOpenAlerts}>
            <ShieldAlert size={16} aria-hidden="true"/>
            <span>
              {alertImpact.status==='inside'
                ?'Ada peringatan dini BMKG (prediksi) di wilayah ini — lihat detail'
                :'Ada peringatan dini BMKG (prediksi) di wilayah Jombang lain'}
            </span>
            <ChevronRight size={16} aria-hidden="true"/>
          </button>
        )}
      </div>

      {/* Prominent Live Radar / Satellite Ground Truth Card */}
      {sat&&(
        <div className="tc-sat-card" data-level={satLevel} data-active={satActive||undefined} role="status">
          <span className="wx-satellite-dot" aria-hidden="true"/>
          <div className="wx-satellite-copy">
            <span className="wx-satellite-kicker">
              <Satellite size={12} aria-hidden="true"/>
              <span>{sat.source==='Radar Cuaca Live'?'LIVE RADAR CUACA DOPPLER':'LIVE SATELIT BMKG HIMAWARI-9'} · {weatherTime(sat.observedAt)}</span>
            </span>
            <strong>{sat.label}</strong>
            <p>{sat.detail} Warna di peta hujan adalah pantauan aktual paling dekat dengan kondisi nyata saat ini.</p>
          </div>
        </div>
      )}

      {/* Honest Prediction Disclaimer */}
      <div className="tc-prediction-disclaimer" role="note">
        <Info size={16} aria-hidden="true"/>
        <div>
          <strong>Prakiraan cuaca &amp; peringatan dini hanya prediksi</strong>
          <p>
            Angka suhu, kondisi cuaca per 3 jam, dan peringatan dini BMKG bersifat prediksi sehingga besar kemungkinan bisa berbeda dari kondisi nyata. Untuk cek hujan saat ini, jadikan warna peta <b>Satelit BMKG Himawari-9</b> dan <b>CCTV terdekat</b> sebagai patokan utama.
          </p>
        </div>
      </div>

      <div className="tc-metrics-grid">
        <article className="tc-metric-card tc-metric-sat">
          <div className="tc-metric-head">
            <Satellite size={15} aria-hidden="true"/>
            <span>Hujan Saat Ini</span>
          </div>
          <strong style={{color:satShort.color}}>{satShort.value}</strong>
          <small>{satShort.note}</small>
        </article>

        <article className="tc-metric-card">
          <div className="tc-metric-head">
            <Wind size={15} aria-hidden="true"/>
            <span>Angin</span>
          </div>
          <strong>{chosen.windSpeed===null?'—':`${Math.round(chosen.windSpeed)} km/j`}</strong>
          <small>{windSub}</small>
        </article>

        <article className="tc-metric-card">
          <div className="tc-metric-head">
            <Droplets size={15} aria-hidden="true"/>
            <span>Lembap</span>
          </div>
          <strong>{chosen.humidity===null?'—':`${Math.round(chosen.humidity)}%`}</strong>
          <small>{describeHumidityPlain(chosen.humidity)}</small>
        </article>
      </div>

      {data.meta.message&&<p className="weather-message" role="status">{data.meta.message}</p>}

      <div className="tc-hourly-section">
        <div className="wx-section-heading">
          <div>
            <div className="tc-section-title-row">
              <h3>{isBmkg?'Prakiraan BMKG (per 3 jam)':'Prakiraan per jam'}</h3>
              <span className="tc-pred-pill">Hanya Prediksi</span>
            </div>
            {data.location&&isBmkg&&(
              <p className="tc-bmkg-ref">Ref. BMKG: {data.location.village}, Kec. {data.location.district}</p>
            )}
            {selectedTime&&<button type="button" className="tc-reset-time" onClick={()=>onTime(null)}>Kembali ke jam sekarang</button>}
          </div>
          <div className="tc-hourly-nav">
            <button type="button" aria-label="Geser prakiraan ke kiri" onClick={()=>scrollHourly(-1)}><ChevronLeft size={16}/></button>
            <button type="button" aria-label="Geser prakiraan ke kanan" onClick={()=>scrollHourly(1)}><ChevronRight size={16}/></button>
          </div>
        </div>

        {dayGroups.length>1&&(
          <div className="tc-day-tabs" role="tablist" aria-label="Pilih hari prakiraan">
            {dayGroups.map(day=>(
              <button
                key={day.key}
                type="button"
                role="tab"
                aria-selected={activeDay?.key===day.key}
                className="tc-day-chip"
                onClick={()=>{
                  setSelectedDayKey(day.key);
                  hourlyRef.current?.scrollTo({left:0,behavior:'smooth'});
                }}
              >
                <strong>{day.label}</strong>
                <span>
                  {day.minTemp!==null&&day.maxTemp!==null?`${day.minTemp}°–${day.maxTemp}°`:day.sublabel}
                  {day.hasRainForecast?' · Potensi hujan':''}
                </span>
              </button>
            ))}
          </div>
        )}

        <div ref={hourlyRef} className="wx-hourly tc-hourly" role="region" aria-label="Prakiraan cuaca BMKG" tabIndex={0}>
          {(activeDay?.slots||upcomingSlots).map((slot,index)=>{
            const isFirstNow=activeDay?.key===dayGroups[0]?.key&&index===0;
            const isSelected=selectedTime===slot.time||(!selectedTime&&isFirstNow);
            const rainy=isRainyWeatherDescription(slot.description);
            return (
              <button
                type="button"
                key={slot.time}
                className="wx-hour tc-hour tc-hour-bmkg"
                data-selected={isSelected}
                data-rainy={rainy||undefined}
                aria-pressed={isSelected}
                onClick={()=>onTime(isFirstNow?null:slot.time)}
              >
                <time dateTime={slot.time}>
                  {isFirstNow?'Saat ini':new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',hourCycle:'h23'}).format(new Date(slot.time))+'.00'}
                </time>
                <WeatherSymbol code={slot.weatherCode} description={slot.description} size={24}/>
                <strong>{slot.temperature===null?'—':`${Math.round(slot.temperature)}°`}</strong>
                <span className="tc-hour-desc">{slot.description}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="wx-model-note">
        Pantauan hujan terkini berasal dari <a href={data.satelliteRain?.sourceUrl||'https://www.rainviewer.com/'} target="_blank" rel="noopener noreferrer">{data.satelliteRain?.source==='BMKG Himawari-9'?'Satelit BMKG Himawari-9':'Komposit Radar Cuaca Live (RainViewer)'}</a> (diperbarui tiap 10 menit). Prakiraan cuaca bersumber dari <a href={data.meta.sourceUrl} target="_blank" rel="noopener noreferrer">{isBmkg?'API Resmi BMKG':'Open-Meteo (cadangan)'}</a> · pembaruan {weatherTime(data.meta.sourceUpdatedAt,true)}.
      </p>
    </div>
  );
}
