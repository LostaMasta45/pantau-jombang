'use client';
import {useEffect,useState} from 'react';
import {Accordion,ToggleGroup} from 'radix-ui';
import {
  ChevronDown,
  Clock3,
  Cloud,
  CloudRain,
  ExternalLink,
  Gauge,
  History,
  Info,
  LoaderCircle,
  Pause,
  Play,
  Radio,
  Satellite,
  TriangleAlert,
} from 'lucide-react';
import type {RadarData,RainFrame,RainMapCoverage} from '@/lib/weather/types';
import {weatherTime} from './use-weather';
import {RainLegend,RainLegendDetails} from './rain-legend';
import './rain-timeline.css';

export type RainTimelineProps={
  data:RadarData|null;
  coverage:RainMapCoverage;
  frame:RainFrame|null;
  displayedId:string;
  playing:boolean;
  enabled:boolean;
  error:string;
  speed:number;
  onSpeed:(speed:number)=>void;
  onPlay:()=>void;
  onFrame:(id:string)=>void;
  onEnabled:()=>void;
  onRetry:()=>void;
};

export function RainTimeControls({data,frame,playing,enabled,error,onPlay,onFrame,onRetry}:RainTimelineProps){
  const frames=data?.frames||[],index=Math.max(0,frames.findIndex(item=>item.id===frame?.id));
  const [draft,setDraft]=useState<number|null>(null);
  const cursor=draft??index,preview=frames[Math.round(cursor)]||frame;
  const latest=frames.findLast(item=>item.kind==='past');
  const isLatestLive=!!preview&&!!latest&&preview.id===latest.id;
  const isForecast=preview?.kind==='forecast';
  const unavailable=error||data?.meta.status==='unavailable'||!!data&&(!data.enabled||!frames.length);
  const disabled=!enabled||!frames.length||!!unavailable;
  const explanation=!enabled?'Lapisan hujan dimatikan. Aktifkan untuk melihat peta hujan.':unavailable?'Data hujan belum tersedia. Coba muat ulang.':!frames.length?'Menghubungkan data satelit BMKG.':'Geser untuk melihat arah gerak awan hujan BMKG Himawari-9.';

  useEffect(()=>{
    if(draft===null)return;
    const timer=setTimeout(()=>{const item=frames[Math.round(draft)];if(item&&item.id!==frame?.id)onFrame(item.id);},100);
    return()=>clearTimeout(timer);
  },[draft,frames,frame?.id,onFrame]);

  function commit(){const item=frames[Math.round(cursor)];if(item&&draft!==null)onFrame(item.id);setDraft(null);}
  function pauseForScrub(){if(playing)onPlay();}

  return (
    <section className="wx-time-controls tc-time-controls" aria-label="Kontrol waktu peta hujan" title={explanation}>
      <button className="wx-play" type="button" onClick={onPlay} disabled={disabled||frames.length<2} aria-label={playing?'Jeda animasi hujan':'Putar animasi hujan'}>
        {playing?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}
      </button>
      {unavailable?(
        <button type="button" className="wx-time-retry" onClick={onRetry}>Coba lagi</button>
      ):(
        <span className="wx-control-time">
          {preview?(
            <time dateTime={preview.time}>
              {weatherTime(preview.time).replace(' WIB','')}
              <small className="tc-time-kind" data-kind={isForecast?'forecast':isLatestLive?'live':'past'}>
                {isForecast?'Prediksi':isLatestLive?'● Live':'Riwayat'}
              </small>
            </time>
          ):(
            <span>--:--<small>{enabled?'Memuat':'Nonaktif'}</small></span>
          )}
        </span>
      )}
      <div className="wx-time-scrubber" data-scrubbing={draft!==null}>
        <span className="wx-time-rail" aria-hidden="true">
          <i className="wx-time-progress" style={{transform:`scaleX(${frames.length>1?cursor/(frames.length-1):0})`}}/>
          {latest&&frames.length>1&&<i className="wx-time-now-marker" style={{left:`${frames.findIndex(item=>item.id===latest.id)/(frames.length-1)*100}%`}}/>}
        </span>
        <input
          aria-label="Waktu frame peta hujan"
          aria-description={explanation}
          aria-valuetext={preview?`Pantauan satelit BMKG ${weatherTime(preview.time)}`:'Belum tersedia'}
          type="range"
          min={0}
          max={Math.max(0,frames.length-1)}
          step={1}
          value={cursor}
          disabled={disabled}
          onPointerDown={pauseForScrub}
          onKeyDown={pauseForScrub}
          onChange={event=>{pauseForScrub();setDraft(Number(event.target.value));}}
          onPointerUp={commit}
          onPointerCancel={()=>setDraft(null)}
          onKeyUp={commit}
          onBlur={commit}
        />
      </div>
      <button className="wx-now" type="button" data-live={isLatestLive} onClick={()=>{setDraft(null);if(latest)onFrame(latest.id);}} disabled={disabled||!latest}>
        <Radio size={14}/>
        <span>Sekarang</span>
      </button>
      <span className="sr-only" role="status">{disabled?explanation:''}</span>
    </section>
  );
}

export function RainTimeline({data,coverage,frame,displayedId,playing,enabled,error,speed,onSpeed,onFrame,onEnabled,onRetry}:RainTimelineProps){
  const frames=data?.frames||[];
  const firstForecast=frames.find(item=>item.kind==='forecast');
  const latest=frames.findLast(item=>item.kind==='past');
  const displayed=frames.find(item=>item.id===displayedId);
  const unavailable=error||(data&&(!data.enabled||!frames.length)?data.meta.message||'Belum ada gambar hujan yang dapat ditampilkan.':'');
  const waiting=enabled&&!unavailable&&(!frame||displayedId!==frame.id||coverage.frameId!==frame.id||coverage.state==='loading');
  const state=!enabled?'disabled':unavailable?'error':waiting?'loading':coverage.state;
  const isRainViewer=frame?.source==='rainviewer'||(!frame&&data?.meta.source==='RainViewer');
  const isBmkg=frame?.source==='bmkg-himawari'||(!frame&&data?.meta.source==='BMKG');
  const isPrimaryLive=isRainViewer||isBmkg;
  const isEmergencyBackup=!!data&&!isPrimaryLive;
  const status=state==='disabled'?{title:'Peta hujan sedang dimatikan',detail:'Nyalakan tombol di atas untuk melihat area hujan di Jombang & seluruh Jawa Timur.',Icon:Info}
    :state==='error'?{title:'Peta hujan belum tersedia',detail:unavailable,Icon:TriangleAlert}
    :state==='loading'?{title:'Memuat radar hujan terbaru…',detail:'Menyiapkan lapisan warna hujan seluruh Jawa Timur.',Icon:LoaderCircle}
    :state==='painted'?{title:'Terpantau hujan di sebagian peta',detail:isRainViewer?'Lihat warna hijau, kuning, oranye, atau merah di seluruh Jawa Timur (geser/perkecil peta untuk cek Mojokerto, Surabaya, Kediri, Malang, dll.).':isBmkg?'Lihat warna hijau, kuning, oranye, atau merah di peta untuk tahu daerah yang sedang hujan dari satelit BMKG Himawari-9.':'Sumber radar utama sedang gangguan sementara — menampilkan peta hujan cadangan otomatis.',Icon:CloudRain}
    :state==='empty'?{title:'Belum tampak hujan di area peta',detail:'Pantauan radar cuaca saat ini terlihat bersih. Kondisi lokal tetap bisa berubah sewaktu-waktu.',Icon:Cloud}
    :{title:'Memeriksa cakupan hujan',detail:'Geser atau perkecil peta sedikit bila area hujan belum terbaca.',Icon:Info};
  const sequence=frames.filter(item=>item.kind===frame?.kind);
  const intervals=sequence.slice(1).map((item,i)=>(Date.parse(item.time)-Date.parse(sequence[i].time))/60000).filter(value=>Number.isFinite(value)&&value>0);
  const interval=intervals.length&&intervals.every(value=>value===intervals[0])?intervals[0]:(isPrimaryLive?10:null);
  const StatusIcon=status.Icon;
  const frameIndex=frames.findIndex(item=>item.id===frame?.id);

  return (
    <section className="wx-rain-timeline" aria-label="Detail peta hujan" data-enabled={enabled} aria-busy={waiting}>
      <header className="wx-rain-intro">
        <span className="wx-rain-eyebrow">
          <Satellite size={13} aria-hidden="true"/>
          {isEmergencyBackup?'RADAR CADANGAN OTOMATIS':isRainViewer?'RADAR CUACA LIVE · DOPPLER':'SATELIT BMKG HIMAWARI-9'}
        </span>
        <h2>Pantau arah gerak hujan nyata.</h2>
        <p>Tekan tombol Putar untuk melihat pergerakan hujan aktual hingga 2 jam terakhir — apakah sedang mendekat atau menjauh dari lokasimu.</p>
      </header>

      <div className="wx-timeline-top">
        <button type="button" className="wx-layer-pill" aria-pressed={enabled} onClick={onEnabled}>
          <CloudRain size={16}/>
          <span>Tampilkan warna hujan</span>
          <i aria-hidden="true"/>
        </button>
        <span className="wx-frame-chip">
          {isEmergencyBackup?'Cadangan':isRainViewer?'Live Radar':'Live BMKG'}
          {frameIndex>=0&&<span>{String(frameIndex+1).padStart(2,'0')} / {String(frames.length).padStart(2,'0')}</span>}
        </span>
      </div>

      <div className="wx-rain-status" data-state={state} role="status" aria-live={playing?'off':'polite'} aria-atomic="true">
        <span className="wx-rain-status-icon"><StatusIcon size={22} aria-hidden="true"/></span>
        <div>
          <span className="wx-rain-status-kicker">KONDISI PETA SAAT INI</span>
          <strong>{status.title}</strong>
          <p>{status.detail}</p>
        </div>
      </div>

      {enabled&&unavailable&&<div className="wx-timeline-error"><button type="button" onClick={onRetry}>Coba lagi</button></div>}

      <div className="wx-rain-time-card">
        <span>
          <Clock3 size={17} aria-hidden="true"/>
          <span>Waktu citra<strong>{frame?<time dateTime={frame.time}>{weatherTime(frame.time)}</time>:'Belum tersedia'}</strong></span>
        </span>
        <span className="wx-frame-cadence">{interval?<>Update tiap <strong>{interval} menit</strong></>:<>Update<strong>Menunggu data</strong></>}</span>
      </div>

      <div className="wx-timeline-mode">
        {firstForecast?(
          <ToggleGroup.Root
            type="single"
            value={frame?.kind||''}
            onValueChange={value=>{
              const chosen=value==='past'?latest:value==='forecast'?firstForecast:null;
              if(chosen)onFrame(chosen.id);
            }}
            aria-label="Pilih mode waktu hujan"
          >
            <ToggleGroup.Item value="past" disabled={!enabled||!latest}><History size={14} aria-hidden="true"/>Sekarang (BMKG)</ToggleGroup.Item>
            <ToggleGroup.Item value="forecast" disabled={!enabled||!firstForecast}><CloudRain size={14} aria-hidden="true"/>Prediksi Dekat</ToggleGroup.Item>
          </ToggleGroup.Root>
        ):(
          <div className="tc-bmkg-mode-badge">
            <History size={15} aria-hidden="true"/>
            <span>{isEmergencyBackup?'Riwayat radar cadangan → Live':isRainViewer?'Riwayat radar aktual → Live':'Riwayat aktual BMKG → Live'}</span>
          </div>
        )}
        <label className="wx-speed-control">
          <Gauge size={15} aria-hidden="true"/>
          <span className="sr-only">Kecepatan</span>
          <select aria-label="Kecepatan animasi hujan" value={speed} disabled={!enabled||frames.length<2} onChange={event=>onSpeed(Number(event.target.value))}>
            <option value={.5}>0,5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </label>
      </div>

      {enabled&&(data?.meta.status==='stale'||isEmergencyBackup)&&data?.meta.message&&(
        <p className="wx-timeline-caption tc-timeline-backup-note" role="status">{data.meta.message}</p>
      )}
      {enabled&&<RainLegend/>}

      <Accordion.Root className="wx-rain-accordion" type="multiple">
        <Accordion.Item value="colors">
          <Accordion.Header><Accordion.Trigger>Detail lengkap arti warna<ChevronDown size={16} aria-hidden="true"/></Accordion.Trigger></Accordion.Header>
          <Accordion.Content><div className="wx-rain-accordion-content"><RainLegendDetails/></div></Accordion.Content>
        </Accordion.Item>
        <Accordion.Item value="source">
          <Accordion.Header><Accordion.Trigger>Sumber data &amp; radar BMKG<ChevronDown size={16} aria-hidden="true"/></Accordion.Trigger></Accordion.Header>
          <Accordion.Content>
            <div className="wx-rain-accordion-content">
              <dl>
                <div><dt>Gambar di peta</dt><dd>{!enabled?'Lapisan dimatikan':displayed?<time dateTime={displayed.time}>{weatherTime(displayed.time,true)}</time>:'Belum ada gambar siap'}</dd></div>
                <div><dt>Sumber aktif</dt><dd>{frame?.source==='rainviewer'?'RainViewer · Komposit Radar Doppler Live (skala dBZ WOFI/BMKG)':frame?.source==='librewxr'?'LibreWXR (cadangan otomatis saat radar utama gangguan)':'BMKG Inderaja · Satelit Himawari-9 Jatim'}</dd></div>
                <div><dt>Pembaruan sumber</dt><dd>{weatherTime(data?.meta.sourceUpdatedAt||null,true)}</dd></div>
              </dl>
              <p>Peta hujan utama menggunakan data komposit radar Doppler live (RainViewer) yang diperbarui tiap 10 menit dengan skala warna hijau–kuning–oranye–merah setara radar WOFI BMKG. Bila perlu perbandingan langsung dengan stasiun Juanda, buka portal WOFI BMKG.</p>
              <a href="https://stamet-juanda.bmkg.go.id/radar/" target="_blank" rel="noopener noreferrer">Buka Radar Doppler WOFI BMKG Juanda<ExternalLink size={13} aria-hidden="true"/></a><br/>
              <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer">Sumber Komposit Radar · RainViewer<ExternalLink size={13} aria-hidden="true"/></a>
            </div>
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>

      <div className="wx-rain-footnote">
        <Info size={15} aria-hidden="true"/>
        <p>Citra satelit BMKG diperbarui tiap 10 menit dan paling mendekati hujan nyata saat ini. Padukan dengan CCTV terdekat untuk melihat kondisi jalan secara langsung.</p>
      </div>
    </section>
  );
}
