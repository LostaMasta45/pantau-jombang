import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {FloatingViewer} from '@/components/baru/floating-viewer';
export const metadata:Metadata={title:'Peta & Kamera Live | Pantau Jombang',description:'Cari lokasi, buka CCTV publik Jombang, dan simpan kamera pilihanmu dalam satu peta.',alternates:{canonical:'/pantau'},openGraph:{title:'Jelajahi kamera Jombang',url:'/pantau'}};
export default function PantauPage(){
  const tileOrigin=process.env.NEXT_PUBLIC_MAP_TILE_URL?new URL(process.env.NEXT_PUBLIC_MAP_TILE_URL).origin:null;
  return <>{tileOrigin&&<link rel="preconnect" href={tileOrigin}/>}<FloatingViewer cameras={cameras} desktopList/></>;
}
