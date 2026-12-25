'use client';

import Link from 'next/link';
import {useEffect,useId,useMemo,useState} from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  CloudRain,
  Droplets,
  Info,
  MapPin,
  RefreshCw,
  Satellite,
  Wind,
} from 'lucide-react';
import type {Camera} from '@/lib/catalog';
import type {AlertData,ForecastData} from '@/lib/weather/types';
import {DEFAULT_DISTRICT,JOMBANG_CENTER,inJombang} from '@/lib/weather/regions';
import {findNearestDistrict,resolveBmkgVillageForPoint} from '@/lib/weather/location-label';
import {
  describeHumidityPlain,
  describeSatelliteRainShort,
  describeWindDirectionPlain,
  describeWindPlain,
  evaluateAlertImpact,
  isRainyWeatherDescription,
  summarizeWeatherForHumans,
} from '@/lib/weather/plain-language';
import {LocationRegionSelector} from './location-region-selector';
import {AlertPanel} from './weather-alert-panel';
import {WeatherSymbol} from './point-forecast';
import {useWeather,weatherTime} from './use-weather';
import './camera-weather.css';

export function CameraWeather({
  camera,
  open,
  onOpenChange,
}:{
  camera:Camera;
  open:boolean;
  onOpenChange:(open:boolean)=>void;
}){
  const id=useId();
  const validPosition=camera.position&&inJombang(camera.position)?camera.position:null;
  const autoDistrict=useMemo(
    ()=>validPosition?findNearestDistrict(validPosition)?.district??null:null,
    [validPosition],
  );
  const autoVillage=useMemo(
    ()=>validPosition?resolveBmkgVillageForPoint(validPosition):'',
    [validPosition],
  );

  const [district,setDistrict]=useState(autoDistrict?.code??DEFAULT_DISTRICT);
  const [manualVillage,setManualVillage]=useState('');

  useEffect(()=>{
    setDistrict(autoDistrict?.code??DEFAULT_DISTRICT);
    setManualVillage('');
  },[camera.id,autoDistrict?.code]);

  const activeVillage=manualVillage||autoVillage;
  const forecastUrl=useMemo(()=>{
    if(validPosition){
      const params=new URLSearchParams({
        lat:validPosition.lat.toFixed(5),
        lng:validPosition.lng.toFixed(5),
      });
      if(manualVillage)params.set('adm4',manualVillage);
      return `/api/weather/bmkg-point?${params.toString()}`;
    }
    if(activeVillage)return `/api/weather/bmkg-point?adm4=${encodeURIComponent(activeVillage)}`;
    return null;
  },[validPosition,manualVillage,activeVillage]);

  const forecast=useWeather<ForecastData>(forecastUrl,900000,open);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,open);

  const now=Date.now();
  const activeAlerts=useMemo(
    ()=>(alerts.data?.alerts||[]).filter(alert=>Date.parse(alert.expiresAt)>now),
    [alerts.data?.alerts,now],
  );
  const alertImpact=useMemo(
    ()=>evaluateAlertImpact(validPosition??JOMBANG_CENTER,activeAlerts),
    [validPosition,activeAlerts],
  );

  const data=forecast.data;
  const intervalMs=(data?.intervalMinutes??180)*60000;
  const upcomingSlots=useMemo(
    ()=>(data?.slots||[]).filter(slot=>Date.parse(slot.time)+intervalMs>now),
    [data?.slots,intervalMs,now],
  );
  const current=data?.current||upcomingSlots[0]||null;
  const summary=useMemo(
    ()=>current
      ?summarizeWeatherForHumans({
        current,
        satelliteRain:data?.satelliteRain??null,
        upcomingSlots,
        alertImpact,
        now,
      })
      :null,
    [current,data?.satelliteRain,upcomingSlots,alertImpact,now],
  );
  const satShort=useMemo(
    ()=>describeSatelliteRainShort(data?.satelliteRain??null,forecast.loading),
    [data?.satelliteRain,forecast.loading],
  );

  const locationLabel=data?.location
    ?`${data.location.village}, Kec. ${data.location.district}`
    :autoDistrict
      ?`Sekitar Kec. ${autoDistrict.name}`
      :camera.name;

  const isBmkg=data?.meta.source==='BMKG';
  const windDirText=current?describeWindDirectionPlain(current.windDirection):'';
  const windSub=current
    ?[describeWindPlain(current.windSpeed),windDirText?`dari ${windDirText}`:''].filter(Boolean).join(' · ')
    :'';

  return (
    <section className="camera-weather" data-open={open||undefined}>
      <button
        type="button"
        className="camera-weather-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={()=>onOpenChange(!open)}
      >
        <CloudRain size={20} aria-hidden="true"/>
        <span>
          Cuaca sekitar kamera
          <small className="cw-toggle-meta">
            {summary?(
              <>
                <span className="cw-toggle-dot" style={{background:summary.rainColor}} aria-hidden="true"/>
                {summary.badgeText}
                {current?.temperature!==null&&current?.temperature!==undefined?` · ${Math.round(current.temperature)}°C`:''}
              </>
            ):(
              validPosition
                ?`Satelit BMKG Himawari-9 · ${autoDistrict?`Kec. ${autoDistrict.name}`:'Jombang'}`
                :'Pilih desa untuk prakiraan resmi BMKG'
            )}
          </small>
        </span>
        <ChevronDown className="camera-weather-chevron" size={18} aria-hidden="true"/>
      </button>

      <div
        id={id}
        className="camera-weather-body"
        hidden={!open}
        role="region"
        aria-label="Cuaca satelit BMKG dan peringatan sekitar kamera"
        tabIndex={open?0:-1}
      >
        <div className="cw-stack">
          {!validPosition&&!manualVillage&&(
            <div className="camera-weather-context">
              <MapPin size={18} aria-hidden="true"/>
              <div>
                <strong>Titik koordinat kamera belum dipastikan</strong>
                <p>Pilih kecamatan dan desa terdekat untuk melihat prakiraan resmi BMKG 3 jam.</p>
              </div>
            </div>
          )}

          {forecast.loading&&!data&&(
            <p role="status" className="weather-muted">
              Memuat pantauan satelit BMKG Himawari-9 &amp; prakiraan resmi…
            </p>
          )}

          {(forecast.error||data?.meta.status==='unavailable')&&(
            <div role="status" className="weather-message">
              <p>{data?.meta.message||'Data cuaca BMKG belum dapat dimuat saat ini.'}</p>
              <button type="button" className="weather-inline-button" onClick={forecast.retry}>
                <RefreshCw size={14} aria-hidden="true"/>Coba lagi
              </button>
            </div>
          )}

          {data&&data.meta.status!=='unavailable'&&current&&summary&&(
            <>
              <div className="cw-hero" data-tone={summary.tone}>
                <div className="cw-hero-top">
                  <span className="cw-badge">
                    <i style={{background:summary.rainColor}} aria-hidden="true"/>
                    <span>{summary.badgeText}</span>
                  </span>
                  <span className="cw-source-tag">
                    {summary.isSatelliteLive?(data.satelliteRain?.source==='Radar Cuaca Live'?'LIVE RADAR':'LIVE SATELIT'):'BMKG'} · WIB
                  </span>
                </div>

                <div className="cw-hero-main">
                  <div className="cw-temp-wrap">
                    <span className="cw-temp">
                      {current.temperature===null?'—':Math.round(current.temperature)}<sup>°</sup>
                    </span>
                    <div className="cw-cond">
                      <b>{current.description}</b>
                      <small>
                        {locationLabel} · Prakiraan {isBmkg?'BMKG':'cadangan'} (prediksi)
                      </small>
                    </div>
                  </div>
                  <span className="cw-icon">
                    <WeatherSymbol code={current.weatherCode} description={current.description} size={28}/>
                  </span>
                </div>

                <div className="cw-summary" role="status">
                  <strong>{summary.headline}</strong>
                  <p>{summary.advice}</p>
                </div>
              </div>

              {data.satelliteRain&&(
                <div
                  className="cw-sat-strip"
                  data-active={(data.satelliteRain.level!=='none'||data.satelliteRain.nearbyLevel!=='none')||undefined}
                  role="status"
                >
                  <Satellite size={18} aria-hidden="true"/>
                  <div>
                    <strong>{data.satelliteRain.source==='Radar Cuaca Live'?'Radar Cuaca Live (Aktual)':'Satelit BMKG Himawari-9 (Aktual)'}: {satShort.value}</strong>
                    <p>
                      {data.satelliteRain.label}
                      {data.satelliteRain.observedAt?` · Pantauan ${weatherTime(data.satelliteRain.observedAt)}`:''}
                    </p>
                  </div>
                </div>
              )}

              <div className="cw-metrics">
                <div className="cw-metric">
                  <Droplets size={16} aria-hidden="true"/>
                  <div>
                    <span>Kelembapan</span>
                    <strong>{current.humidity===null?'—':`${current.humidity}%`}</strong>
                    <small>{describeHumidityPlain(current.humidity)}</small>
                  </div>
                </div>
                <div className="cw-metric">
                  <Wind size={16} aria-hidden="true"/>
                  <div>
                    <span>Angin</span>
                    <strong>{current.windSpeed===null?'—':`${current.windSpeed} km/jam`}</strong>
                    <small>{windSub||'Tenang'}</small>
                  </div>
                </div>
              </div>

              {upcomingSlots.length>0&&(
                <>
                  <div className="cw-slots-head">
                    <strong>Prakiraan BMKG per 3 jam</strong>
                    <span>{isBmkg?'Resmi BMKG':'Data cadangan'}</span>
                  </div>
                  <div className="cw-slots" role="region" aria-label="Prakiraan BMKG per 3 jam" tabIndex={0}>
                    {upcomingSlots.slice(0,8).map(slot=>{
                      const rainy=isRainyWeatherDescription(slot.description);
                      return (
                        <article className="cw-slot" data-rainy={rainy||undefined} key={slot.time}>
                          <time dateTime={slot.time}>{weatherTime(slot.time)}</time>
                          <WeatherSymbol code={slot.weatherCode} description={slot.description} size={22}/>
                          <strong>{slot.temperature===null?'—':`${Math.round(slot.temperature)}°C`}</strong>
                          <span>{slot.description}</span>
                        </article>
                      );
                    })}
                  </div>
                </>
              )}

              <div className="cw-disclaimer" role="note">
                <Info size={15} aria-hidden="true"/>
                <span>
                  Prakiraan per 3 jam bersifat <strong>prediksi</strong> dan bisa berbeda dari kondisi nyata. Gunakan warna <strong>Satelit Himawari-9</strong> &amp; tayangan <strong>CCTV</strong> sebagai patokan hujan langsung.
                </span>
              </div>
            </>
          )}

          <details className="cw-region-override" open={!validPosition||undefined}>
            <summary>
              <MapPin size={15} aria-hidden="true"/>
              {validPosition?'Ganti desa prakiraan BMKG (opsional)':'Pilih kecamatan & desa BMKG'}
            </summary>
            <div className="cw-region-override-body">
              <p>
                {validPosition
                  ?`Otomatis memakai acuan BMKG untuk ${locationLabel}. Kamu tetap bisa memilih desa lain di sekitar kamera.`
                  :'Pilih kecamatan dan desa untuk memuat prakiraan cuaca resmi BMKG.'}
              </p>
              <LocationRegionSelector
                district={district}
                village={activeVillage}
                onDistrict={code=>{setDistrict(code);setManualVillage('');}}
                onVillage={setManualVillage}
              />
              {validPosition&&manualVillage&&(
                <button
                  type="button"
                  className="cw-reset-btn"
                  onClick={()=>{setDistrict(autoDistrict?.code??DEFAULT_DISTRICT);setManualVillage('');}}
                >
                  Kembali ke wilayah otomatis kamera
                </button>
              )}
            </div>
          </details>

          <AlertPanel
            data={alerts.data}
            loading={alerts.loading}
            error={alerts.error}
            onRetry={alerts.retry}
            alertImpact={alertImpact}
            locationLabel={locationLabel}
          />

          <Link className="weather-inline-button cw-cta-link" href={`/cuaca?camera=${camera.id}`}>
            <span>Buka peta hujan di titik kamera ini</span>
            <ArrowUpRight size={18} aria-hidden="true"/>
          </Link>
        </div>
      </div>
    </section>
  );
}
