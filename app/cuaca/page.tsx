import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {WeatherExplorer} from '@/components/weather/weather-explorer';
export const metadata:Metadata={title:'Cuaca Jombang & CCTV Sekitar | Pantau Jombang',description:'Peta estimasi hujan bergerak, prakiraan Open-Meteo, peringatan BMKG, dan CCTV sekitar lokasi di Jombang.',alternates:{canonical:'/cuaca'}};
export default function WeatherPage(){return <WeatherExplorer cameras={cameras}/>;}
