'use client';
import {Crosshair,LocateFixed,RefreshCw,X} from 'lucide-react';
import type {useCurrentLocation} from './use-current-location';
import {PRECISE_LOCATION_METERS} from './use-current-location';

export function CurrentLocationStatus({location,inRegion,approximate,onApproximate,onStop}:{location:ReturnType<typeof useCurrentLocation>;inRegion:boolean;approximate:boolean;onApproximate:()=>void;onStop:()=>void}){
  const {enabled,fix,error,fresh,precise,retry}=location;
  if(!enabled&&!error)return null;
  const accuracy=fix?fix.accuracy>=1000?`${(fix.accuracy/1000).toLocaleString('id-ID',{maximumFractionDigits:1})} km`:`${Math.ceil(fix.accuracy)} m`:'';
  const title=error?'Periksa lokasi perangkat':!fix?'Mencari lokasimu…':!fresh?'Menunggu posisi terbaru':!inRegion?'Di luar wilayah Jombang':precise?'Lokasiku terhubung':approximate?'Memakai posisi perkiraan':'Posisi masih perkiraan';
  const description=error||(!fix?'Izinkan lokasi. Ketelitian tinggi sedang diminta ke perangkat.':!fresh?'Posisi terakhir tidak dipakai sebagai lokasi terkini. Menunggu sinyal GPS baru.':!inRegion?'Cuaca di aplikasi ini mencakup Kabupaten Jombang. Lokasi pilihan sebelumnya tetap dipakai.':precise?`Ketelitian perangkat ±${accuracy}. Lingkaran biru menunjukkan radius perkiraan.`:`Ketelitian perangkat ±${accuracy}. Menunggu radius ≤${PRECISE_LOCATION_METERS} m${approximate?'.':'; lokasi cuaca belum dipindahkan.'}`);
  return <section className="wx-gps-status" data-precise={precise} aria-label="Status lokasi perangkat"><div className="wx-gps-status-heading"><LocateFixed size={17} aria-hidden="true"/><strong>{title}</strong><button type="button" aria-label="Matikan Lokasiku" onClick={onStop}><X size={16}/></button></div><p role="status" aria-live="polite">{description}</p><div className="wx-gps-actions">{enabled&&fresh&&fix&&!precise&&inRegion&&!approximate&&<button type="button" onClick={onApproximate}><Crosshair size={14}/>Gunakan perkiraan</button>}{enabled&&(error||fix&&!fresh)&&<button type="button" onClick={retry}><RefreshCw size={14}/>Coba lagi</button>}</div></section>;
}
