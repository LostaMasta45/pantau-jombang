import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {WeatherExplorer} from '@/components/weather/weather-explorer';

export const metadata: Metadata = {
  title: 'Cuaca Jombang & Peta Hujan | Pantau Jombang',
  description:
    'Pantauan peta hujan aktual Satelit BMKG Himawari-9, prakiraan cuaca resmi BMKG per 3 jam, dan peringatan dini BMKG untuk seluruh wilayah Kabupaten Jombang.',
  alternates: {canonical: '/cuaca'},
};

export default function WeatherPage() {
  return <WeatherExplorer cameras={cameras} />;
}
