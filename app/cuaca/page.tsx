import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {WeatherExplorer} from '@/components/weather/weather-explorer';
export const metadata:Metadata={title:'Cuaca Jombang & Peta Hujan | Pantau Jombang',description:'Peta estimasi hujan bergerak, prakiraan Open-Meteo, dan peringatan BMKG untuk wilayah Kabupaten Jombang.',alternates:{canonical:'/cuaca'}};
export default function WeatherPage(){return <WeatherExplorer cameras={cameras}/>;}
