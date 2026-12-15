import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {P2Viewer} from '@/components/p2/p2-viewer';

export const metadata: Metadata = {
  title: 'Pratinjau /p2 — Peta CCTV Mobile Native | Pantau Jombang',
  description:
    'Pratinjau UI/UX mobile native gaya Floating Glass + Instant Search + Filter Bottom Sheet terpadu untuk peta CCTV Pantau Jombang.',
  robots: {index: false, follow: false},
};

export default function P2PreviewPage() {
  const tileOrigin = process.env.NEXT_PUBLIC_MAP_TILE_URL
    ? new URL(process.env.NEXT_PUBLIC_MAP_TILE_URL).origin
    : null;
  return (
    <>
      {tileOrigin && <link rel="preconnect" href={tileOrigin} />}
      <P2Viewer cameras={cameras} desktopList />
    </>
  );
}
