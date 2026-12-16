import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {FloatingViewer} from '@/components/baru/floating-viewer';
import {readSnapshot} from '@/lib/health/store';
import {UnderShowcase} from '@/components/under/under-showcase';
import '../under/under.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Peta & Kamera Live | Pantau Jombang',
  description:
    'Cari lokasi, buka CCTV publik Jombang, dan simpan kamera pilihanmu dalam satu peta.',
  alternates: {canonical: '/pantau'},
  openGraph: {title: 'Jelajahi kamera Jombang', url: '/pantau'},
};

async function isUpstreamBlocked(): Promise<boolean> {
  if (process.env.PANTAU_FORCE_UNDER === '0') return false;
  if (process.env.PANTAU_FORCE_UNDER === '1') return true;
  try {
    const snapshot = await readSnapshot();
    const connectedCount = Object.values(snapshot.cameras ?? {}).filter(
      item => item?.status === 'connected',
    ).length;
    if (snapshot.source?.state === 'ready' && connectedCount > 0) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export default async function PantauPage() {
  if (await isUpstreamBlocked()) {
    return <UnderShowcase initialStyle="editorial" />;
  }

  const tileOrigin = process.env.NEXT_PUBLIC_MAP_TILE_URL
    ? new URL(process.env.NEXT_PUBLIC_MAP_TILE_URL).origin
    : null;
  return (
    <>
      {tileOrigin && <link rel="preconnect" href={tileOrigin} />}
      <FloatingViewer cameras={cameras} desktopList />
    </>
  );
}
