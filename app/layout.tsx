import type {Metadata} from 'next';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import './globals.css';
const origin=process.env.NEXT_PUBLIC_SITE_URL||(process.env.VERCEL_URL?`https://${process.env.VERCEL_URL}`:'http://localhost:3012');
export const metadata:Metadata={metadataBase:new URL(origin),title:'Pantau Jombang · Peta CCTV Publik',description:'Jelajahi peta CCTV publik Jombang, simpan kamera favorit dan lihat gambar dalam layar penuh. Snapshot audit selalu diberi tanggal.',alternates:{canonical:'/'},openGraph:{title:'Pantau Jombang · Jombang, lebih dekat.',description:'Peta kamera ruang publik, favorit dan fullscreen. Penampil independen dengan snapshot audit bertanggal.',type:'website',locale:'id_ID',images:[{url:'/snapshots/96.webp',alt:'Snapshot audit Perbatasan Mojoagung Barat, 2 November 2026'}]},twitter:{card:'summary_large_image'},robots:{index:false,follow:false}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>;}
