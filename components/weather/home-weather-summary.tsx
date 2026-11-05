'use client';
import {useRef} from 'react';
import Link from 'next/link';
import {ArrowUpRight,CloudRain,CloudSun,MapPin,ShieldCheck} from 'lucide-react';
import {LazyMotion,m,useInView,useReducedMotion} from 'motion/react';
import type {AlertData} from '@/lib/weather/types';
import {WeatherSkyArt} from './weather-loading-art';
import {useWeather} from './use-weather';
import './home-weather-summary.css';

const features=()=>import('@/components/explorer-motion-features').then(module=>module.default);

export function HomeWeatherSummary(){
  const host=useRef<HTMLElement>(null);
  const inView=useInView(host,{margin:'120px'}),reduced=useReducedMotion();
  const {data,error,loading}=useWeather<AlertData>('/api/weather/alerts',60000,inView);
  const count=data?.alerts.filter(alert=>Date.parse(alert.expiresAt)>Date.now()&&Date.parse(alert.startsAt)<=Date.now()).length||0;
  const checking=!inView&&!data||loading&&!data;
  const uncertain=!!error||!data||data.meta.status!=='available';
  const status=checking?'Memeriksa peringatan BMKG…':uncertain?'Status peringatan belum dapat dipastikan.':count?`${count} peringatan BMKG aktif untuk Jombang.`:'Tidak ada peringatan aktif pada feed yang terbaca.';
  return <LazyMotion features={features} strict><section ref={host} className="home-weather-feature home-section" id="cuaca" aria-labelledby="home-weather-title">
    <div className="home-weather-card">
      <div className="home-weather-copy"><span className="home-weather-badge"><CloudSun size={15} aria-hidden="true"/>ADA YANG BARU DI KOTAMU<span>CUACA</span></span><h2 id="home-weather-title">Sebelum berangkat,<br/><span>lihat juga langitnya.</span></h2><p>Jalanan sudah kamu lihat.<br className="home-weather-desktop-break"/> Sekarang, kenali cuaca di sekitarnya.</p>
        <ul className="home-weather-capabilities"><li><CloudSun size={16} aria-hidden="true"/><span>Prakiraan per jam</span></li><li><CloudRain size={16} aria-hidden="true"/><span>Peta estimasi hujan</span></li><li><ShieldCheck size={16} aria-hidden="true"/><span>Peringatan BMKG</span></li></ul>
        <Link href="/cuaca" className="home-weather-cta" prefetch={false}>Lihat cuaca Jombang<span><ArrowUpRight size={19} aria-hidden="true"/></span></Link>
        <span className="home-weather-small-note">Cuaca, peta, dan CCTV. Dalam satu pandangan.</span>
      </div>
      <div className="home-weather-visual" aria-hidden="true"><div className="home-weather-visual-grid"/><div className="home-weather-location"><MapPin size={12}/>JOMBANG, JAWA TIMUR</div><m.div className="home-weather-art" initial={false} animate={{opacity:inView?1:.65}} transition={{duration:reduced?0:.25,ease:[.23,1,.32,1]}}><WeatherSkyArt still={!inView||reduced!==false}/></m.div><div className="home-weather-visual-label"><span>LANGIT BOLEH BERUBAH.</span><strong>Kita tetap terhubung<span>.</span></strong></div></div>
      <div className="home-weather-alert" data-warning={!checking&&!uncertain&&count>0}><ShieldCheck size={14} aria-hidden="true"/><p role="status">{status}</p><a href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber BMKG<ArrowUpRight size={12} aria-hidden="true"/></a></div>
    </div>
  </section></LazyMotion>;
}
