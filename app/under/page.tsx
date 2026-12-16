import type {Metadata} from 'next';
import {UnderShowcase} from '@/components/under/under-showcase';
import type {UnderStyleId} from '@/components/under/under-data';
import './under.css';

export const metadata: Metadata = {
  title: 'Status Layanan CCTV · Pantau Jombang',
  description:
    'Layanan pemantauan CCTV Pantau Jombang sementara belum dapat tayang karena akses masih diblokir oleh Diskominfo Jombang, padahal 100% gratis untuk warga.',
  robots: {index: false, follow: false},
};

function parseStyleParam(raw: string | string[] | undefined): UnderStyleId {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === '2' || value === 'control') return 'control';
  if (value === '3' || value === 'glass') return 'glass';
  return 'editorial';
}

export default async function UnderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <UnderShowcase initialStyle={parseStyleParam(params.style)} />;
}
