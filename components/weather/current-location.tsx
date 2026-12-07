'use client';
import {AlertCircle,Crosshair,LoaderCircle,LocateFixed,RefreshCw,X} from 'lucide-react';
import type {useCurrentLocation} from './use-current-location';

export function CurrentLocationStatus({
  location,
  inRegion,
  areaLabel,
  onCenter,
  onStop,
  onManual,
}:{
  location:ReturnType<typeof useCurrentLocation>;
  inRegion:boolean;
  areaLabel:string;
  onCenter:()=>void;
  onStop:()=>void;
  onManual:()=>void;
}){
  const {enabled,fix,error,denied,fresh,precise,retry}=location;
  // Keep map clean once accurate GPS inside Jombang is locked — user already sees their area name & blue dot.
  const lockedAndClean=enabled&&fresh&&!!fix&&inRegion&&precise&&!error;
  if((!enabled&&!error)||lockedAndClean)return null;

  const accuracy=fix?fix.accuracy>=1000?`${(fix.accuracy/1000).toLocaleString('id-ID',{maximumFractionDigits:1})} km`:`${Math.ceil(fix.accuracy)} m`:'';
  const locating=enabled&&!fix&&!error;
  const outside=enabled&&fresh&&!!fix&&!inRegion;
  const approx=enabled&&fresh&&!!fix&&inRegion&&!precise;

  const title=denied
    ?'Izin lokasi belum aktif'
    :error
      ?'Sinyal lokasi belum siap'
      :locating
        ?'Mencari lokasimu…'
        :outside
          ?'Di luar wilayah Jombang'
          :approx
            ?`Lokasi perkiraan · ${areaLabel}`
            :'Memperbarui posisimu…';

  const description=denied
    ?'Aktifkan izin lokasi di browser atau pilih kecamatan secara manual.'
    :error
      ?error
      :locating
        ?'Ketuk "Izinkan" pada pop-up browser agar GPS mengunci titik akuratmu.'
        :outside
          ?'Peta cuaca khusus Kabupaten Jombang. Kamu tetap bisa pantau Pusat Jombang.'
          :approx
            ?`Radius ±${accuracy}. Sedang mencari sinyal GPS yang lebih presisi.`
            :'Menunggu pembaruan posisi terbaru dari perangkat.';

  return (
    <section
      className="tc-gps-chip"
      data-tone={denied||error||outside?'warn':locating?'busy':'approx'}
      aria-label="Status lokasi perangkat"
    >
      <div className="tc-gps-chip-top">
        <span className="tc-gps-chip-icon" aria-hidden="true">
          {locating?<LoaderCircle size={16} className="tc-spin"/>:denied||error||outside?<AlertCircle size={16}/>:<LocateFixed size={16}/>}
        </span>
        <div className="tc-gps-chip-copy">
          <strong>{title}</strong>
          <p role="status" aria-live="polite">{description}</p>
        </div>
        <button type="button" className="tc-gps-chip-close" aria-label="Tutup status lokasi" onClick={onStop}>
          <X size={16}/>
        </button>
      </div>
      <div className="tc-gps-chip-actions">
        {approx&&<button type="button" onClick={onCenter}><Crosshair size={14}/>Pusatkan peta</button>}
        {(enabled||error)&&!outside&&<button type="button" onClick={retry}><RefreshCw size={14}/>{denied?'Coba lagi':'Perbarui'}</button>}
        {(denied||outside)&&<button type="button" onClick={onManual}>Pilih desa manual</button>}
      </div>
    </section>
  );
}
