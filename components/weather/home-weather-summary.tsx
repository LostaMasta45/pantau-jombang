'use client';
import {useMemo,useRef} from 'react';
import Link from 'next/link';
import {ArrowUpRight,CloudRain,CloudSun,MapPin,Satellite,ShieldCheck} from 'lucide-react';
import {LazyMotion,useInView} from 'motion/react';
import type {AlertData,ForecastData} from '@/lib/weather/types';
import {JOMBANG_CENTER} from '@/lib/weather/regions';
import {evaluateAlertImpact,summarizeWeatherForHumans} from '@/lib/weather/plain-language';
import {WeatherSkyArt} from './weather-loading-art';
import {useWeather,weatherTime} from './use-weather';
import './home-weather-summary.css';

const features=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const HOME_BMKG_URL=`/api/weather/bmkg-point?lat=${JOMBANG_CENTER.lat}&lng=${JOMBANG_CENTER.lng}`;

export function HomeWeatherSummary(){
  const host=useRef<HTMLElement>(null);
  const inView=useInView(host,{margin:'120px'});
  const {data,error,loading}=useWeather<AlertData>('/api/weather/alerts',60000,inView);
  const point=useWeather<ForecastData>(HOME_BMKG_URL,900000,inView);

  const now=Date.now();
  const activeAlerts=useMemo(
    ()=>(data?.alerts||[]).filter(alert=>Date.parse(alert.expiresAt)>now&&Date.parse(alert.startsAt)<=now),
    [data?.alerts,now],
  );
  const count=activeAlerts.length;
  const checking=(!inView&&!data)||(loading&&!data);
  const uncertain=!!error||!data||data.meta.status!=='available';
  const status=checking
    ?'Memeriksa peringatan dini BMKG…'
    :uncertain
      ?'Status peringatan dini BMKG belum dapat dipastikan.'
      :count
        ?`${count} peringatan dini BMKG (prediksi potensi cuaca ekstrem) aktif untuk Jombang.`
        :'Aman — Tidak ada peringatan dini BMKG yang aktif untuk Kabupaten Jombang.';

  const liveSummary=useMemo(()=>{
    const forecast=point.data;
    if(!forecast||forecast.meta.status==='unavailable')return null;
    const intervalMs=(forecast.intervalMinutes??180)*60000;
    const upcoming=(forecast.slots||[]).filter(slot=>Date.parse(slot.time)+intervalMs>now);
    const current=forecast.current||upcoming[0];
    if(!current)return null;
    const impact=evaluateAlertImpact(JOMBANG_CENTER,activeAlerts);
    const human=summarizeWeatherForHumans({
      current,
      satelliteRain:forecast.satelliteRain??null,
      upcomingSlots:upcoming,
      alertImpact:impact,
      now,
    });
    return {
      temp:current.temperature!==null?`${Math.round(current.temperature)}°C`:'—',
      description:current.description,
      badge:human.badgeText,
      tone:human.tone,
      color:human.rainColor,
      observedAt:forecast.satelliteRain?.observedAt||forecast.meta.sourceUpdatedAt||null,
      isLiveSat:human.isSatelliteLive,
    };
  },[point.data,activeAlerts,now]);

  const pointChecking=(!inView&&!point.data)||(point.loading&&!point.data);

  // This card uses scoped CSS loops, including a gentle reduced-motion variant.
  // Keep the shared artwork's JS loops still so both drivers never compete.
  return <LazyMotion features={features} strict><section ref={host} className="home-weather-feature home-section" id="cuaca" aria-labelledby="home-weather-title">
    <div className="home-weather-card">
      <div className="home-weather-copy">
        <span className="home-weather-badge"><CloudSun size={15} aria-hidden="true"/>PANTAUAN RESMI BMKG<span>CUACA</span></span>
        <h2 id="home-weather-title">Sebelum berangkat,<br/><span>lihat juga langitnya.</span></h2>
        <p>Jalanan sudah kamu lihat.<br className="home-weather-desktop-break"/> Sekarang, cek pantauan hujan satelit BMKG di sekitarmu.</p>
        <ul className="home-weather-capabilities">
          <li><Satellite size={16} aria-hidden="true"/><span>Satelit hujan Himawari-9</span></li>
          <li><CloudRain size={16} aria-hidden="true"/><span>Prakiraan BMKG per 3 jam</span></li>
          <li><ShieldCheck size={16} aria-hidden="true"/><span>Peringatan dini BMKG</span></li>
        </ul>
        <Link href="/cuaca" className="home-weather-cta">Lihat cuaca Jombang<span><ArrowUpRight size={19} aria-hidden="true"/></span></Link>
        <span className="home-weather-small-note">Pantauan hujan aktual satelit, prakiraan BMKG, dan CCTV. Dalam satu pandangan.</span>
      </div>
      <div className="home-weather-visual">
        <div className="home-weather-visual-grid" aria-hidden="true"/>
        <div className="home-weather-location" aria-hidden="true"><MapPin size={12}/>JOMBANG, JAWA TIMUR</div>
        <div className="home-weather-art" data-sky-active={inView} aria-hidden="true"><WeatherSkyArt still/></div>
        <div className="home-weather-live-pill" data-tone={liveSummary?.tone||'calm'} role="status" aria-live="polite">
          {liveSummary?(
            <>
              <div className="home-weather-live-top">
                <span className="home-weather-live-badge">
                  <i style={{background:liveSummary.color}} aria-hidden="true"/>
                  {liveSummary.badge}
                </span>
                <strong className="home-weather-live-temp">{liveSummary.temp}</strong>
              </div>
              <p className="home-weather-live-meta">
                {liveSummary.description} · Pusat Jombang
                {liveSummary.observedAt?` · ${weatherTime(liveSummary.observedAt)}`:''}
              </p>
            </>
          ):(
            <p className="home-weather-live-loading">
              {pointChecking?'Memuat pantauan Satelit BMKG Himawari-9…':'Buka peta cuaca untuk pantauan BMKG terbaru.'}
            </p>
          )}
        </div>
        <div className="home-weather-visual-label" aria-hidden="true"><span>LANGIT BOLEH BERUBAH.</span><strong>Kita tetap terhubung<span>.</span></strong></div>
      </div>
      <div className="home-weather-alert" data-warning={!checking&&!uncertain&&count>0}><ShieldCheck size={14} aria-hidden="true"/><p role="status">{status}</p><a href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber BMKG<ArrowUpRight size={12} aria-hidden="true"/></a></div>
    </div>
  </section></LazyMotion>;
}
