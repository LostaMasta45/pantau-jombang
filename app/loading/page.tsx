import type {Metadata} from 'next';
import {LoadingPreview} from '@/components/loading-preview';

export const metadata: Metadata = {
  title: '8 Ide Loading Peta & Kamera · Pantau Jombang',
  description: 'Empat ide loading peta: susunan tile, perjalanan rute, lipatan peta, dan pencarian lokasi. Beserta empat konsep pembuka dan kamera dalam tema terang dan gelap.',
  robots: {index: false, follow: false},
};

export default function LoadingPage() {
  return <LoadingPreview />;
}
