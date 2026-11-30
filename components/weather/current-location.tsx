'use client';
import {Crosshair,LocateFixed,RefreshCw,X} from 'lucide-react';
import type {useCurrentLocation} from './use-current-location';

export function CurrentLocationStatus({location,inRegion,onCenter,onStop}:{location:ReturnType<typeof useCurrentLocation>;inRegion:boolean;onCenter:()=>void;onStop:()=>void}){
  const {enabled,fix,error,fresh,precise,retry}=location;
  if(!enabled&&!error)return null;
  const accuracy=fix?fix.accuracy>=1000?`${(fix.accuracy/1000).toLocaleString('id-ID',{maximumFractionDigits:1})} km`:`${Math.ceil(fix.accuracy)} m`:'';
  const title=error?'Periksa lokasi perangkat':!fix?'Mencari lokasimu…':!fresh?'Menunggu posisi terbaru':!inRegion?'Di luar wilayah Jombang':precise?'Lokasiku terhubung':'Lokasiku · perkiraan';
  const description=!fix?'Izinkan lokasi. Meminta posisi terbaru dengan ketelitian tinggi.':!fresh?'Posisi terakhir sudah lama. Menunggu pembaruan perangkat.':!inRegion?'Cuaca di aplikasi ini mencakup Kabupaten Jombang. Lokasi pilihan sebelumnya tetap dipakai.':`Cuaca mengikuti posisi perangkat ±${accuracy}. ${precise?'Lingkaran biru menunjukkan radius ketelitian.':'Posisi ini masih perkiraan; mencari pembaruan yang lebih akurat.'}`;
  return <section className="wx-gps-status" data-precise={precise} aria-label="Status lokasi perangkat"><div className="wx-gps-status-heading"><LocateFixed size={17} aria-hidden="true"/><strong>{title}</strong><button type="button" aria-label="Matikan Lokasiku" onClick={onStop}><X size={16}/></button></div><p role="status" aria-live="polite">{error||description}</p>{error&&fix&&<p>{description}</p>}{fix&&<small className="wx-gps-coordinates">{fix.lat.toFixed(5)}, {fix.lng.toFixed(5)} · ±{accuracy}</small>}{fix&&!precise&&<p>HP: aktifkan lokasi presisi. PC: aktifkan layanan lokasi dan Wi-Fi; ketelitian mengikuti data perangkat.</p>}<div className="wx-gps-actions">{enabled&&fresh&&fix&&inRegion&&<button type="button" onClick={onCenter}><Crosshair size={14}/>Pusatkan peta</button>}{enabled&&<button type="button" onClick={retry}><RefreshCw size={14}/>Perbarui lokasi</button>}</div></section>;
}
