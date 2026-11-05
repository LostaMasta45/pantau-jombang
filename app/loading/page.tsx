import type {Metadata} from 'next';
import {LoadingPreview} from '@/components/loading-preview';

export const metadata: Metadata = {
  title: '12 Ide Motion Cuaca, Peta & Kamera · Pantau Jombang',
  description: 'Empat ide loading cuaca bergerak otomatis: langit berganti, rintik di kota, peta hujan, dan jejak angin. Beserta delapan ide peta dan kamera, dengan pratinjau layar penuh.',
  robots: {index: false, follow: false},
};

export default function LoadingPage() {
  return <LoadingPreview />;
}
