'use client';
import {ChevronDown,ChevronLeft,ChevronRight,Pause,Play,Radio,Cloud,CloudRain,Info,LoaderCircle,TriangleAlert} from 'lucide-react';
import type {RadarData,RainFrame,RainMapCoverage} from '@/lib/weather/types';
import {weatherTime} from './use-weather';

export function RainTimeline({data,coverage,frame,displayedId,playing,enabled,error,onPlay,onFrame,onEnabled,onRetry}:{data:RadarData|null;coverage:RainMapCoverage;frame:RainFrame|null;displayedId:string;playing:boolean;enabled:boolean;error:string;onPlay:()=>void;onFrame:(id:string)=>void;onEnabled:()=>void;onRetry:()=>void}){
  const frames=data?.frames||[],index=Math.max(0,frames.findIndex(item=>item.id===frame?.id));
  const latest=frames.findLast(item=>item.kind==='past');
  const displayed=frames.find(item=>item.id===displayedId);
  const unavailable=error||(data&&(!data.enabled||!frames.length)?data.meta.message||'Belum ada gambar hujan yang dapat ditampilkan.':'');
  const waiting=enabled&&!unavailable&&(!frame||displayedId!==frame.id||coverage.frameId!==frame.id||coverage.state==='loading');
  const state=!enabled?'disabled':unavailable?'error':waiting?'loading':coverage.state;
  const status=state==='disabled'?{title:'Lapisan hujan dimatikan',detail:'Nyalakan untuk melihat gambar estimasi hujan.',Icon:Info}
    :state==='error'?{title:'Data hujan belum tersedia',detail:unavailable,Icon:TriangleAlert}
    :state==='loading'?{title:'Memuat gambar hujan…',detail:'Status diperbarui setelah gambar siap.',Icon:LoaderCircle}
    :state==='painted'?{title:'Ada hujan tergambar di peta',detail:'Warna menunjukkan area estimasi hujan pada waktu ini.',Icon:CloudRain}
    :state==='empty'?{title:'Tidak ada hujan tergambar',detail:'Di cakupan peta pada waktu ini. Kondisi di lapangan bisa berbeda.',Icon:Cloud}
    :{title:'Status hujan belum dapat dipastikan',detail:'Cakupan gambar belum cukup untuk membaca area peta ini.',Icon:Info};
  const sequence=frames.filter(item=>item.kind===frame?.kind);
  const intervals=sequence.slice(1).map((item,i)=>(Date.parse(item.time)-Date.parse(sequence[i].time))/60000).filter(value=>Number.isFinite(value)&&value>0);
  const interval=intervals.length&&intervals.every(value=>value===intervals[0])?intervals[0]:null;
  const StatusIcon=status.Icon;
  return <section className="wx-rain-timeline" aria-label="Pemutaran peta estimasi hujan" data-enabled={enabled} aria-busy={waiting}>
    <div className="wx-timeline-top"><button type="button" className="wx-layer-pill" aria-pressed={enabled} onClick={onEnabled}><CloudRain size={15}/><span>Estimasi hujan</span><i aria-hidden="true"/></button><div className="wx-frame-label"><span>{!enabled?'Lapisan dimatikan':unavailable?'Frame belum termuat':waiting?'Memuat frame':frame?.kind==='forecast'?'Prakiraan pendek':'Riwayat pengamatan'}</span><strong>{frame?weatherTime(frame.time):data?'Waktu belum tersedia':'Menghubungkan…'}</strong></div></div>
    <div className="wx-rain-status" data-state={state} role="status" aria-live={playing?'off':'polite'} aria-atomic="true"><StatusIcon size={18} aria-hidden="true"/><div><strong>{status.title}</strong><p>{status.detail}</p></div></div>
    {enabled&&unavailable?<div className="wx-timeline-error"><button type="button" onClick={onRetry}>Coba lagi</button></div>:<><div className="wx-timeline-controls"><button className="wx-play" type="button" onClick={onPlay} disabled={!enabled||frames.length<2} aria-label={playing?'Jeda animasi hujan':'Putar animasi hujan'}>{playing?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}</button><button className="wx-frame-step" type="button" aria-label="Frame sebelumnya" disabled={!enabled||!frames.length} onClick={()=>onFrame(frames[(index-1+frames.length)%frames.length].id)}><ChevronLeft size={17}/></button><input aria-label="Waktu frame estimasi hujan" aria-valuetext={frame?`${frame.kind==='forecast'?'Prakiraan':'Riwayat'} ${weatherTime(frame.time)}`:'Belum tersedia'} type="range" min={0} max={Math.max(0,frames.length-1)} step={1} value={index} disabled={!enabled||!frames.length} onChange={event=>{const item=frames[Number(event.target.value)];if(item)onFrame(item.id);}}/><button className="wx-frame-step" type="button" aria-label="Frame berikutnya" disabled={!enabled||!frames.length} onClick={()=>onFrame(frames[(index+1)%frames.length].id)}><ChevronRight size={17}/></button><button className="wx-now" type="button" onClick={()=>{if(latest)onFrame(latest.id);}} disabled={!enabled||!latest}><Radio size={13}/><span>Terkini</span></button></div><div className="wx-timeline-axis"><span>{frames[0]?weatherTime(frames[0].time):'Riwayat'}</span><span>Satelit / model · LibreWXR</span><span>{frames.at(-1)?weatherTime(frames.at(-1)!.time):'Prakiraan'}</span></div></>}
    {enabled&&!unavailable&&<p className="wx-timeline-caption">{interval&&interval>1?`Gambar tiap ${interval} menit, bukan setiap menit.`:interval===1?'Gambar tiap 1 menit. Ini estimasi satelit/model.':'Geser waktu untuk memilih gambar estimasi hujan.'}</p>}
    {enabled&&data?.meta.status==='stale'&&<p className="wx-timeline-caption">Data terlambat diperbarui. Perhatikan waktu gambar.</p>}
    <details className="wx-rain-details">
      <summary>Detail hujan<ChevronDown size={15} aria-hidden="true"/></summary>
      <dl>
        <div><dt>Waktu pilihan</dt><dd>{frame?<time dateTime={frame.time}>{weatherTime(frame.time,true)}</time>:'Belum tersedia'}</dd></div>
        <div><dt>Gambar di peta</dt><dd>{!enabled?'Lapisan dimatikan':displayed?<><time dateTime={displayed.time}>{weatherTime(displayed.time,true)}</time>{displayed.id!==frame?.id&&<span>Gambar terakhir; pengganti belum siap.</span>}</>:'Belum ada gambar siap'}</dd></div>
        <div><dt>Jenis gambar</dt><dd>{frame?.kind==='forecast'?'Prakiraan pendek':frame?'Riwayat estimasi':'Belum tersedia'}</dd></div>
        <div><dt>Jarak antarframe</dt><dd>{interval?`${interval} menit`:intervals.length?'Bervariasi mengikuti sumber':'Belum tersedia'}</dd></div>
        <div><dt>Pembaruan sumber</dt><dd>{weatherTime(data?.meta.sourceUpdatedAt||null,true)}</dd></div>
        <div><dt>Data diambil</dt><dd>{weatherTime(data?.meta.retrievedAt||null,true)}</dd></div>
      </dl>
      <p>Status mengikuti gambar pada area peta yang sedang terlihat, bukan pengukuran tepat di titik pilihan. Geser atau perbesar peta untuk melihat area lain.</p>
      <p>Area kosong belum memastikan tidak hujan. Warna gambar belum diterjemahkan menjadi intensitas atau jumlah hujan.</p>
      <a href="https://librewxr.net/" target="_blank" rel="noopener noreferrer">Sumber: LibreWXR / NOAA / Open-Meteo</a>
    </details>
  </section>;
}
