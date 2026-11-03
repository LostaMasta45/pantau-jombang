import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {FloatingViewer} from '@/components/baru/floating-viewer';

export const metadata: Metadata = {
  title: 'Jelajahi Jombang · Tampilan Baru',
  description: 'Jelajahi CCTV publik Jombang dengan ruang peta yang lebih lapang.',
  robots: {index: false, follow: false},
  alternates: {canonical: '/pantau'},
};

export default function NewExplorerPage() {
  return <FloatingViewer cameras={cameras}/>;
}
