import type {Metadata} from 'next';
import {FloatingViewer} from '@/components/baru/floating-viewer';
import {cameras} from '@/lib/catalog';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import '../pantau/explorer.css';
import '../baru/workspace.css';
import '../pantau/desktop-list.css';

export const metadata: Metadata = {
  title: 'Pratinjau daftar desktop | Pantau Jombang',
  robots: {index: false, follow: false},
  alternates: {canonical: '/pantau'},
};

export default async function DesktopPreviewPage({searchParams}: {
  searchParams: Promise<{view?: string | string[]; camera?: string | string[]}>;
}) {
  const {view, camera} = await searchParams;
  const cameraId = typeof camera === 'string' && /^\d+$/.test(camera) ? Number(camera) : null;
  return <FloatingViewer cameras={cameras} initialView={view === 'map' ? 'map' : 'list'} defaultView="list" initialCameraId={cameraId} desktopList/>;
}
