'use client';
import Link from 'next/link';
import {useState} from 'react';
import {CloudRain} from 'lucide-react';
import type {Camera} from '@/lib/catalog';
import type {AlertData,ForecastData} from '@/lib/weather/types';
import {DEFAULT_DISTRICT} from '@/lib/weather/regions';
import {AlertPanel,ForecastPanel,RegionSelector} from './weather-panels';
import {useWeather} from './use-weather';

export function CameraWeather({camera}:{camera:Camera}){
  const [open,setOpen]=useState(false),[district,setDistrict]=useState(DEFAULT_DISTRICT),[village,setVillage]=useState('');
  const forecast=useWeather<ForecastData>(village?`/api/weather/forecast?adm4=${village}`:null,1800000,open);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,open);
  return <details className="camera-weather" onToggle={event=>setOpen(event.currentTarget.open)}><summary><CloudRain size={16} aria-hidden="true"/>Cuaca di sekitar kamera<span>Prakiraan & peringatan</span></summary><div className="camera-weather-body"><p className="weather-muted">Desa lokasi kamera belum dipetakan dengan pasti. Pilih desa secara manual; prakiraan ini berlaku untuk desa pilihanmu.</p><RegionSelector district={district} village={village} onDistrict={code=>{setDistrict(code);setVillage('');}} onVillage={setVillage}/><ForecastPanel data={forecast.data} loading={forecast.loading} error={forecast.error} onRetry={forecast.retry}/><AlertPanel data={alerts.data} loading={alerts.loading} error={alerts.error} onRetry={alerts.retry}/><Link className="weather-inline-button" href={`/cuaca?camera=${camera.id}`} prefetch={false}>Buka peta cuaca & CCTV sekitar</Link></div></details>;
}
