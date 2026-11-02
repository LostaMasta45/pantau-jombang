import type {Metadata} from 'next';
import {cameras} from '@/lib/catalog';
import {Viewer} from '@/components/viewer';
export const metadata:Metadata={title:'Peta & Kamera Live | Pantau Jombang',description:'Cari lokasi, buka CCTV publik Jombang, dan simpan kamera pilihanmu dalam satu peta.',alternates:{canonical:'/pantau'},openGraph:{title:'Jelajahi kamera Jombang',url:'/pantau'}};
export default function PantauPage(){return <Viewer cameras={cameras}/>;}
