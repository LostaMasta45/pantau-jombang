'use client';
import Link from 'next/link';
import {useId,useState} from 'react';
import {CloudRain} from 'lucide-react';
import type {Camera} from '@/lib/catalog';
import type {AlertData,ForecastData} from '@/lib/weather/types';
import {DEFAULT_DISTRICT} from '@/lib/weather/regions';
import {AlertPanel,ForecastPanel,RegionSelector} from './weather-panels';
import {useWeather} from './use-weather';

export function CameraWeather({camera,open,onOpenChange}:{camera:Camera;open:boolean;onOpenChange:(open:boolean)=>void}){
  const id=useId();
  const [district,setDistrict]=useState(DEFAULT_DISTRICT),[village,setVillage]=useState('');
  const forecast=useWeather<ForecastData>(village?`/api/weather/forecast?adm4=${village}`:null,1800000,open);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,open);
  return <section className="camera-weather" data-open={open||undefined}><button type="button" className="camera-weather-toggle" aria-expanded={open} aria-controls={id} onClick={()=>onOpenChange(!open)}><CloudRain size={20} aria-hidden="true"/><span>Cuaca di sekitar kamera</span><span aria-hidden="true">{open?'−':'+'}</span></button><div id={id} className="camera-weather-body" hidden={!open} role="region" aria-label="Prakiraan dan peringatan sekitar kamera" tabIndex={open?0:-1}><p className="weather-muted">Desa lokasi kamera belum dipetakan dengan pasti. Pilih desa secara manual; prakiraan ini berlaku untuk desa pilihanmu.</p><RegionSelector district={district} village={village} onDistrict={code=>{setDistrict(code);setVillage('');}} onVillage={setVillage}/><ForecastPanel data={forecast.data} loading={forecast.loading} error={forecast.error} onRetry={forecast.retry}/><AlertPanel data={alerts.data} loading={alerts.loading} error={alerts.error} onRetry={alerts.retry}/><Link className="weather-inline-button" href={`/cuaca?camera=${camera.id}`} prefetch={false}>Buka peta cuaca & CCTV sekitar</Link></div></section>;
}
