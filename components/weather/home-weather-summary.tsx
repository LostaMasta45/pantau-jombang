'use client';
import Link from 'next/link';
import {CloudRain,ExternalLink} from 'lucide-react';
import type {AlertData} from '@/lib/weather/types';
import {useWeather} from './use-weather';

export function HomeWeatherSummary(){
  const {data,error,loading}=useWeather<AlertData>('/api/weather/alerts');
  const count=data?.alerts.filter(alert=>Date.parse(alert.expiresAt)>Date.now()&&Date.parse(alert.startsAt)<=Date.now()).length||0;
  return <section className="home-weather-summary home-section" aria-labelledby="home-weather-title"><div><span className="weather-eyebrow">SEBELUM BERANGKAT</span><h2 id="home-weather-title"><CloudRain size={28} aria-hidden="true"/>Cuaca di sekitar jalanmu.</h2><p>Peta estimasi hujan bergerak, prakiraan sekitar lokasi, dan CCTV Jombang.</p><p className="weather-muted" role="status">{loading&&!data?'Memeriksa peringatan BMKG…':error||!data||data.meta.status!=='available'?'Peringatan terkini belum dapat dipastikan.':count?`${count} peringatan BMKG aktif untuk Jombang.`:'Tidak ada peringatan aktif pada feed yang terbaca.'} Estimasi hujan satelit/model tersedia di halaman Cuaca.</p><a className="weather-source" href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber: BMKG<ExternalLink size={12} aria-hidden="true"/></a></div><Link href="/cuaca" className="weather-action" prefetch={false}>Buka Cuaca Jombang<ExternalLink size={16} aria-hidden="true"/></Link></section>;
}
