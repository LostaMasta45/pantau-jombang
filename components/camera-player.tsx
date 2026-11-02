'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Camera as CameraIcon,Maximize,Minimize,Play,Pause,RotateCcw,ZoomIn,ZoomOut,Download,LoaderCircle,Radio,Clock3,ShieldAlert} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {auditTime} from '@/lib/presentation';
import type {Camera} from '@/lib/catalog';

type Descriptor={kind:'mjpeg';src:string;expiresAt:number;checkedAt:string};
export function CameraPlayer({camera}:{camera:Camera}){
  const [descriptor,setDescriptor]=useState<Descriptor|null>(null);const [phase,setPhase]=useState<'connecting'|'connected'|'snapshot'|'paused'>('connecting');
  const [reason,setReason]=useState('');const [retry,setRetry]=useState(0);const [paused,setPaused]=useState(false);const [visible,setVisible]=useState(true);
  const [expanded,setExpanded]=useState(false);const [nativeFull,setNativeFull]=useState(false);const [zoom,setZoom]=useState(1);const [fps,setFps]=useState(10);
  const [mediaReady,setMediaReady]=useState(false);const [saving,setSaving]=useState(false);const [saveError,setSaveError]=useState('');
  const stage=useRef<HTMLDivElement>(null);const live=useRef<HTMLImageElement>(null);const zoomed=useRef<HTMLDivElement>(null);const fullTrigger=useRef<HTMLButtonElement>(null);
  const pan=useRef({x:0,y:0});const pointer=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const full=expanded||nativeFull;
  useEffect(()=>{
    const visibility=()=>setVisible(!document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
    const fullscreen=()=>setNativeFull(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',fullscreen);
    return()=>{document.removeEventListener('visibilitychange',visibility);document.removeEventListener('fullscreenchange',fullscreen);};
  },[]);
  useEffect(()=>{
    setDescriptor(null);setMediaReady(false);
    if(paused||!visible){setPhase('paused');return;}
    const abort=new AbortController();let refresh:ReturnType<typeof setTimeout>|undefined;
    setPhase('connecting');setReason('');
    async function connect(){
      try{
        const response=await fetch('/api/playback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cameraId:camera.id,fps}),signal:AbortSignal.any([abort.signal,AbortSignal.timeout(19000)])});
        const body=await response.json();if(!response.ok)throw new Error(body.error||'Sumber belum mengirim tayangan.');
        const url=new URL(body.src);if(url.protocol!=='https:'||url.hostname!=='cctv.jombangkab.go.id'||url.pathname!=='/zm/cgi-bin/nph-zms'||!Number.isFinite(body.expiresAt))throw new Error('Alamat tayangan tidak valid.');
        if(abort.signal.aborted)return;
        setDescriptor(body);refresh=setTimeout(()=>setRetry(v=>v+1),Math.max(30000,Math.min(body.expiresAt-Date.now()-120000,7200000)));
      }catch(error){if(!abort.signal.aborted){setPhase('snapshot');setReason(error instanceof Error&&error.name!=='TimeoutError'?error.message:'Sumber terlalu lama merespons. Snapshot audit tetap dapat dilihat.');}}
    }
    void connect();
    return()=>{abort.abort();clearTimeout(refresh);};
  },[camera.id,retry,fps,paused,visible]);
  useEffect(()=>{
    if(!descriptor)return;
    setMediaReady(false);let received=false;
    const poll=setInterval(()=>{if(live.current?.naturalWidth){received=true;setMediaReady(true);setPhase('connected');clearInterval(poll);}},200);
    const timeout=setTimeout(()=>{if(!received){setDescriptor(null);setPhase('snapshot');setReason('Browser belum menerima gambar. Koneksi atau sumber kamera mungkin sedang bermasalah.');}},16000);
    return()=>{clearInterval(poll);clearTimeout(timeout);};
  },[descriptor,expanded]);
  const fullscreen=useCallback(async()=>{
    if(expanded){setExpanded(false);return;}
    if(document.fullscreenElement){await document.exitFullscreen().catch(()=>{});return;}
    try{if(!stage.current?.requestFullscreen)throw new Error();await stage.current.requestFullscreen();}catch{setExpanded(true);}
  },[expanded]);
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>{if(event.ctrlKey||event.metaKey||event.altKey||event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return;if(event.key.toLowerCase()==='f'){event.preventDefault();void fullscreen();}};
    document.addEventListener('keydown',handle);return()=>document.removeEventListener('keydown',handle);
  },[fullscreen]);
  const adjust=(value:number)=>{pan.current={x:0,y:0};setZoom(Math.min(3,Math.max(1,value)));};
  const reconnect=()=>{setPaused(false);setRetry(v=>v+1);};
  const failLive=()=>{setDescriptor(null);setMediaReady(false);setPhase('snapshot');setReason('Tayangan belum dapat dibuka dari browser ini. Snapshot di bawah adalah dokumentasi audit, bukan live.');};
  async function save(){
    const current=phase==='connected';const url=current?`/api/stream/${camera.id}?mode=single`:camera.snapshot?.url;
    if(!url)return;setSaving(true);setSaveError('');
    try{const response=await fetch(url,{signal:AbortSignal.timeout(19000)});if(!response.ok)throw new Error('Foto belum dapat diunduh.');const blob=await response.blob();if(!blob.type.startsWith('image/'))throw new Error('Foto belum tersedia.');const object=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=object;anchor.download=`jombang-${camera.id}-${current?'foto-terkini.jpg':'snapshot-audit.webp'}`;anchor.click();setTimeout(()=>URL.revokeObjectURL(object),1000);}catch(error){setSaveError(error instanceof Error?error.message:'Unduhan gagal.');}finally{setSaving(false);}
  }
  const status=phase==='connected'&&mediaReady?'Gambar diterima':phase==='connecting'?'Menghubungkan':phase==='paused'?'Live dijeda':'Snapshot audit';
  function content(){return <div className={`viewer-stage ${full?'is-full':''}`} ref={stage} data-phase={phase}>
    <div className="stage-top"><span className={`stage-status ${phase==='connected'&&mediaReady?'is-connected':''}`}>{phase==='connecting'?<LoaderCircle size={13} className="spin"/>:<span/>}{status}</span><span>{phase==='connected'?'Resolusi dari sumber':'ARSIP · 2 NOV 2026'}</span>{full&&<Button variant="ghost" size="icon" aria-label="Keluar layar penuh" onClick={()=>void fullscreen()}><Minimize size={18}/></Button>}</div>
    <div className={`video-viewport ${zoom>1?'zoomed':''}`} onDoubleClick={()=>void fullscreen()}
      onPointerDown={event=>{if(zoom<=1)return;pointer.current={x:event.clientX,y:event.clientY,left:pan.current.x,top:pan.current.y};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerMove={event=>{if(!pointer.current||!zoomed.current)return;const rect=event.currentTarget.getBoundingClientRect();pan.current={x:Math.max(-rect.width*(zoom-1)/2,Math.min(rect.width*(zoom-1)/2,pointer.current.left+event.clientX-pointer.current.x)),y:Math.max(-rect.height*(zoom-1)/2,Math.min(rect.height*(zoom-1)/2,pointer.current.top+event.clientY-pointer.current.y))};zoomed.current.style.transform=`translate(${pan.current.x}px,${pan.current.y}px) scale(${zoom})`;}}
      onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}}>
      <div className="media-transform" ref={zoomed} style={{transform:`translate(${pan.current.x}px,${pan.current.y}px) scale(${zoom})`}}>
        {camera.snapshot?<img className="audit-image" src={camera.snapshot.url} alt={`Snapshot audit ${camera.name}, ${auditTime(camera.snapshot.capturedAt)}`} draggable={false} width={camera.snapshot.width} height={camera.snapshot.height}/>:<div className="no-snapshot"><CameraIcon size={32}/><strong>Belum ada snapshot</strong><span>Kamera ini belum mengirim pemandangan saat audit.</span></div>}
        {descriptor&&<img key={descriptor.src} ref={live} className={`live-image ${mediaReady?'ready':''}`} src={descriptor.src} alt={`Tayangan dari sumber ${camera.name}`} referrerPolicy="no-referrer" draggable={false} onError={failLive} onLoad={()=>{if(live.current?.naturalWidth){setMediaReady(true);setPhase('connected');}}}/>}
      </div>
      {!(phase==='connected'&&mediaReady)&&camera.snapshot&&<span className="snapshot-stamp"><Clock3 size={12}/>SNAPSHOT AUDIT · BUKAN LIVE</span>}
      {zoom>1&&<span className="zoom-hint">{zoom.toFixed(2)}× · geser gambar</span>}
    </div>
    <div className="player-controls"><div className="control-group"><Button variant="ghost" size="icon" aria-label={paused?'Lanjutkan live':'Jeda live dan lihat snapshot audit'} title={paused?'Lanjutkan live':'Jeda live'} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={17}/>:<Pause size={17}/>}</Button><Button variant="ghost" size="icon" aria-label="Hubungkan ulang kamera" onClick={reconnect}><RotateCcw size={16}/></Button></div><div className="control-group"><Button variant="ghost" size="icon" aria-label="Perkecil gambar" disabled={zoom<=1} onClick={()=>adjust(zoom-.25)}><ZoomOut size={17}/></Button><Button variant="ghost" className="zoom-value" aria-label="Kembalikan zoom ke 100 persen" onClick={()=>adjust(1)}>{Math.round(zoom*100)}%</Button><Button variant="ghost" size="icon" aria-label="Perbesar gambar" disabled={zoom>=3} onClick={()=>adjust(zoom+.25)}><ZoomIn size={17}/></Button><Button variant="ghost" size="icon" aria-label="Unduh foto yang tersedia" disabled={saving||!camera.snapshot&&phase!=='connected'} onClick={()=>void save()}>{saving?<LoaderCircle size={17} className="spin"/>:<Download size={17}/>}</Button><Button ref={fullTrigger} variant="ghost" size="icon" aria-label={full?'Keluar layar penuh':'Buka layar penuh'} title="Layar penuh (F)" onClick={()=>void fullscreen()}>{full?<Minimize size={18}/>:<Maximize size={18}/>}</Button></div></div>
  </div>;}
  return <div className="camera-player">
    {!expanded?content():<div className="expanded-placeholder"><Maximize size={22}/><span>Tayangan sedang diperluas</span><Button variant="outline" onClick={()=>setExpanded(false)}>Kembali</Button></div>}
    <Dialog open={expanded} onOpenChange={setExpanded}><DialogContent className="expanded-dialog" onCloseAutoFocus={event=>{event.preventDefault();fullTrigger.current?.focus();}}><DialogTitle className="sr-only">Layar penuh {camera.name}</DialogTitle><DialogDescription className="sr-only">Tekan Escape atau tombol keluar untuk kembali.</DialogDescription>{expanded?content():null}</DialogContent></Dialog>
    <div className="playback-context" aria-live="polite">{phase==='connecting'?<p><Radio size={14}/>Memeriksa sumber live. Foto audit tetap terlihat sementara.</p>:phase==='connected'?<p className="source-connected"><span/>Gambar diterima dari sumber. Jam kamera belum tentu sinkron.</p>:phase==='paused'?<p><Pause size={14}/>Live dihentikan. Yang ditampilkan adalah snapshot audit.</p>:<div className="source-unavailable"><ShieldAlert size={17}/><div><strong>Live belum tersedia</strong><p>{reason}</p></div><Button variant="ghost" size="icon" aria-label="Coba sumber lagi" onClick={reconnect}><RotateCcw size={15}/></Button></div>}</div>
    {camera.snapshot&&phase!=='connected'&&<p className="snapshot-date">Diambil saat audit: <time dateTime={camera.snapshot.capturedAt}>{auditTime(camera.snapshot.capturedAt)}</time></p>}
    <div className="player-options"><Button variant="outline" className="fullscreen-cta" onClick={()=>void fullscreen()}><Maximize size={15}/>Layar penuh<kbd>F</kbd></Button><Button variant="ghost" className={fps===5?'data-saving active':'data-saving'} aria-pressed={fps===5} onClick={()=>setFps(v=>v===10?5:10)}><Radio size={14}/>{fps===5?'Hemat data aktif':'Hemat data'}</Button></div>
    {saveError&&<p className="download-error" role="status">{saveError}</p>}
  </div>;
}
