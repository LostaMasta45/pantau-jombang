'use client';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type RefObject} from 'react';
import {Camera as CameraIcon,Maximize,Minimize,Play,Pause,RotateCcw,ZoomIn,ZoomOut,Download,LoaderCircle,Radio,WifiOff,Expand,Minimize2,Star,ChevronDown,Share2,Check,Info,X,MapPin,TriangleAlert} from 'lucide-react';
import {DropdownMenu,Collapsible} from 'radix-ui';
import {Input} from '@/components/ui/input';
import {positionLabel} from '@/lib/presentation';
import {Button} from '@/components/ui/button';
import type {Camera} from '@/lib/catalog';
import {closeCamera,recordCamera} from '@/lib/analytics/client';
import {CameraLoader} from './camera-loader';
import type {CameraHealth} from '@/lib/camera-health';
import {CameraCaptureControls} from './camera-capture-controls';
import {cameraFilename, downloadCameraFile} from './camera-recording';
import {frameTimeout, useCameraFrames, type CameraFrame} from './use-camera-frames';
import {useCameraRecording, type CameraLeaveGuard} from './use-camera-recording';

type Descriptor={kind:'mjpeg';src:string;fallbackSrc:string;expiresAt:number;checkedAt:string;framesOnly?:boolean};
type Presentation='compact'|'focus';
type WebkitDocument=Document&{webkitFullscreenElement?:Element|null;webkitExitFullscreen?:()=>Promise<void>|void};
type WebkitElement=HTMLDivElement&{webkitRequestFullscreen?:()=>Promise<void>|void};

export function CameraPlayer({camera,presentation,onPresentationChange,favorite,onToggleFavorite,onHealthChange,onFullscreenChange,captureGuard,desktopList=false,mobile=false}:{
  camera:Camera;presentation:Presentation;onPresentationChange:(value:Presentation)=>void;favorite:boolean;onToggleFavorite:()=>void;onHealthChange?:(id:number,status:CameraHealth['status'])=>void;onFullscreenChange?:(fullscreen:boolean)=>void;captureGuard?:RefObject<CameraLeaveGuard | null>;desktopList?:boolean;mobile?:boolean;
}){
  const recoveryAttempts=useRef(0);
  const [descriptor,setDescriptor]=useState<Descriptor|null>(null);const [phase,setPhase]=useState<'connecting'|'connected'|'unavailable'|'paused'>('connecting');
  const [reason,setReason]=useState('');const [retry,setRetry]=useState(0);const [paused,setPaused]=useState(false);const [visible,setVisible]=useState(true);
  const [infoOpen,setInfoOpen]=useState(false);const [copied,setCopied]=useState(false);const [shareFallback,setShareFallback]=useState('');const [feedback,setFeedback]=useState('');const [menuOpen,setMenuOpen]=useState(false);const [menuKeyboard,setMenuKeyboard]=useState(false);const [nativeFull,setNativeFull]=useState(false);const [immersiveFull,setImmersiveFull]=useState(false);const [zoom,setZoom]=useState(1);const [fps,setFps]=useState(10);
  const [mediaReady,setMediaReady]=useState(false);const [saving,setSaving]=useState(false);const [saveError,setSaveError]=useState('');
  const [loadingVisible,setLoadingVisible]=useState(true);
  useEffect(()=>{
    if(phase==='connecting'){setLoadingVisible(true);return;}
    const timer=setTimeout(()=>setLoadingVisible(false),240);
    return()=>clearTimeout(timer);
  },[phase]);
  const [relay,setRelay]=useState(false);const [relayFrames,setRelayFrames]=useState(false);const [relaySequence,setRelaySequence]=useState(0);const [frameUrl,setFrameUrl]=useState<string|null>(null);const [lastFrame,setLastFrame]=useState('');
  const stage=useRef<HTMLDivElement>(null);const playerRoot=useRef<HTMLDivElement>(null);const moreTrigger=useRef<HTMLButtonElement>(null);const shareInput=useRef<HTMLInputElement>(null);const downloadAbort=useRef<AbortController|null>(null);const live=useRef<HTMLImageElement>(null);const zoomed=useRef<HTMLDivElement>(null);const fullTrigger=useRef<HTMLButtonElement>(null);
  const pan=useRef({x:0,y:0});const pointer=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  const telemetryCamera=useRef(camera.id);
  const isFullscreen=nativeFull||immersiveFull;
  const full=presentation==='focus'||isFullscreen;
  const canvas=useRef<HTMLCanvasElement>(null);
  const frame=useRef<CameraFrame|null>(null);
  const recordFrame=useRef<((canvas:HTMLCanvasElement)=>void)|null>(null);
  const recording=useCameraRecording({cameraId:camera.id, cameraName:camera.name, fps, canvas, frame, recordFrame});
  const captureEnabled=Boolean(descriptor)&&!paused&&visible&&(full||relayFrames||recording.status.phase!=='idle');
  const {ready: decodedReady, acceptPeriodic, resetPeriodic}=useCameraFrames({
    cameraId:camera.id, fps, enabled:captureEnabled, periodic:relayFrames, canvas, frame, recordFrame,
  });
  const showingCanvas=captureEnabled && decodedReady;
  const guard=recording.guard;
  useLayoutEffect(()=>{
    if(!captureGuard)return;
    captureGuard.current=guard;
    return()=>{if(captureGuard.current===guard)captureGuard.current=null;};
  },[captureGuard,guard]);
  useEffect(()=>{
    if(!showingCanvas)return;
    setMediaReady(true);
    setPhase('connected');
  },[showingCanvas]);
  useEffect(()=>{
    onFullscreenChange?.(isFullscreen);
    return()=>{onFullscreenChange?.(false);};
  },[isFullscreen,onFullscreenChange]);
  useEffect(()=>{setImmersiveFull(false);},[camera.id]);
  useEffect(()=>{
    if(telemetryCamera.current!==camera.id){telemetryCamera.current=camera.id;recordCamera(camera.id,paused||!visible?'paused':'connecting');return;}
    recordCamera(camera.id,phase);
  },[camera.id,phase,paused,visible]);
  useEffect(()=>()=>closeCamera(camera.id),[camera.id]);
  useEffect(()=>{
    if(phase==='connected'||phase==='unavailable')onHealthChange?.(camera.id,phase);
  },[camera.id,phase,onHealthChange]);
  useEffect(()=>{
    const doc=document as WebkitDocument;
    const visibility=()=>setVisible(!document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
    const onFsChange=()=>{
      const active=(doc.fullscreenElement??doc.webkitFullscreenElement)===playerRoot.current;
      setNativeFull(active);
      if(active)setImmersiveFull(false);
    };
    document.addEventListener('fullscreenchange',onFsChange);
    document.addEventListener('webkitfullscreenchange',onFsChange);
    return()=>{
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('fullscreenchange',onFsChange);
      document.removeEventListener('webkitfullscreenchange',onFsChange);
    };
  },[]);
  useEffect(()=>{recoveryAttempts.current=0;},[camera.id]);
  useEffect(()=>{
    if(phase==='connected'){recoveryAttempts.current=0;return;}
    if(phase!=='unavailable'||paused||!visible||recoveryAttempts.current>=3)return;
    const delay=5000*2**recoveryAttempts.current;
    const timer=setTimeout(()=>{recoveryAttempts.current++;setRetry(value=>value+1);},delay);
    return()=>clearTimeout(timer);
  },[phase,paused,visible,camera.id]);
  useEffect(()=>{
    setDescriptor(null);setMediaReady(false);setRelay(false);setRelayFrames(false);setRelaySequence(0);setFrameUrl(null);setLastFrame('');resetPeriodic();
    if(paused||!visible){setPhase('paused');return;}
    const abort=new AbortController();let refresh:ReturnType<typeof setTimeout>|undefined;
    setPhase('connecting');setReason('');
    async function connect(){
      try{
        const response=await fetch('/api/playback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cameraId:camera.id,fps}),signal:AbortSignal.any([abort.signal,AbortSignal.timeout(19000)])});
        const body=await response.json();if(!response.ok)throw new Error(body.error||'Sumber belum mengirim tayangan.');
        const url=new URL(body.src);if(url.protocol!=='https:'||url.hostname!=='cctv.jombangkab.go.id'||url.pathname!=='/zm/cgi-bin/nph-zms'||!Number.isFinite(body.expiresAt))throw new Error('Alamat tayangan tidak valid.');
        if(abort.signal.aborted)return;
        setDescriptor(body);if(body.framesOnly){setRelay(true);setRelayFrames(true);}refresh=setTimeout(()=>setRetry(v=>v+1),Math.max(30000,Math.min(body.expiresAt-Date.now()-120000,7200000)));
      }catch(error){if(!abort.signal.aborted){setPhase('unavailable');setReason(error instanceof Error&&error.name!=='TimeoutError'?error.message:'Sumber terlalu lama merespons. Coba hubungkan ulang kamera.');}}
    }
    void connect();
    return()=>{abort.abort();clearTimeout(refresh);};
  },[camera.id,retry,fps,paused,visible,resetPeriodic]);
  useEffect(()=>{
    if(!descriptor||showingCanvas||relay&&relayFrames)return;
    if(!relay||relaySequence===0){setMediaReady(false);setPhase('connecting');}let received=false;
    const poll=setInterval(()=>{if(live.current?.naturalWidth){received=true;setMediaReady(true);setPhase('connected');clearInterval(poll);}},200);
    const timeout=setTimeout(()=>{if(!received){if(relay)setRelayFrames(true);else setRelay(true);}},6000);
    return()=>{clearInterval(poll);clearTimeout(timeout);};
  },[descriptor,relay,relayFrames,relaySequence,showingCanvas]);
  useEffect(()=>{
    if(!descriptor||!relay||relayFrames||paused||!visible||showingCanvas)return;
    const timer=setInterval(()=>setRelaySequence(v=>v+1),13000);return()=>clearInterval(timer);
  },[descriptor,relay,relayFrames,paused,visible,showingCanvas]);
  useEffect(()=>{
    if(!descriptor||!relay||!relayFrames||paused||!visible)return;
    const abort=new AbortController();let timer:ReturnType<typeof setTimeout>;let objectUrl:string|null=null;let failures=0;
    async function frame(){
      try{
        const response=await fetch(`/api/stream/${camera.id}?mode=single`,{cache:'no-store',signal:AbortSignal.any([abort.signal,AbortSignal.timeout(18000)])});
        if(!response.ok)throw new Error('Kamera belum mengirim gambar.');
        const blob=await response.blob();if(!blob.type.startsWith('image/jpeg'))throw new Error('Gambar sumber belum tersedia.');
        const next=URL.createObjectURL(blob);const image=new Image();image.src=next;
        try{await image.decode();}catch(error){URL.revokeObjectURL(next);throw error;}
        if(abort.signal.aborted){URL.revokeObjectURL(next);return;}
        const previous=objectUrl;objectUrl=next;setFrameUrl(next);setLastFrame(new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'}));
        acceptPeriodic({blob,capturedAt:Date.now()});
        setMediaReady(true);setPhase('connected');failures=0;if(previous)URL.revokeObjectURL(previous);
      }catch{if(abort.signal.aborted)return;failures++;if(failures>=2){setDescriptor(null);setMediaReady(false);setFrameUrl(null);setPhase('unavailable');setReason('Kamera belum mengirim gambar terbaru. Coba lagi atau pilih kamera lain.');return;}}
      if(!abort.signal.aborted)timer=setTimeout(frame,fps===5?4000:2000);
    }
    void frame();return()=>{abort.abort();clearTimeout(timer);if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[descriptor,relay,relayFrames,camera.id,fps,paused,visible,acceptPeriodic]);
  // The media node stays in this host through compact, focus and native fullscreen.
  const attachLive=useCallback((element:HTMLImageElement|null)=>{
    live.current=element;
    if(!element)return;
    // Strict Mode replays ref setup while the element is still attached.
    return()=>{queueMicrotask(()=>{if(!element.isConnected)element.removeAttribute('src');});if(live.current===element)live.current=null;};
  },[]);
  useEffect(()=>()=>downloadAbort.current?.abort(),[]);
  useEffect(()=>{if(!feedback&&!copied)return;const timer=setTimeout(()=>{setFeedback('');setCopied(false);},2600);return()=>clearTimeout(timer);},[feedback,copied]);
  useEffect(()=>{if(shareFallback)shareInput.current?.focus();},[shareFallback]);
  const fullscreen=useCallback(async()=>{
    const doc=document as WebkitDocument;
    const root=playerRoot.current as WebkitElement|null;
    if((doc.fullscreenElement??doc.webkitFullscreenElement)===root){
      if(doc.exitFullscreen)await doc.exitFullscreen().catch(()=>{});
      else if(doc.webkitExitFullscreen)await Promise.resolve(doc.webkitExitFullscreen()).catch(()=>{});
      setNativeFull(false);
      return;
    }
    if(immersiveFull){
      setImmersiveFull(false);
      return;
    }
    try{
      if(root?.requestFullscreen){
        await root.requestFullscreen();
        return;
      }
      if(root?.webkitRequestFullscreen){
        await Promise.resolve(root.webkitRequestFullscreen());
        return;
      }
      throw new Error('Fullscreen API unavailable');
    }catch{
      setImmersiveFull(true);
    }
  },[immersiveFull]);
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>{
      const target=event.target;
      if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||!(target instanceof HTMLElement)||!playerRoot.current?.closest('.camera-detail')?.contains(target)||target.closest('input,textarea,select,[contenteditable="true"],[role="menu"],[role="listbox"]'))return;
      if(menuOpen||target.closest('[role="dialog"]'))return;
      if(event.key.toLowerCase()==='f'){event.preventDefault();void fullscreen();}
      if(event.key==='Escape'&&!document.fullscreenElement){
        if(immersiveFull){event.preventDefault();setImmersiveFull(false);fullTrigger.current?.focus();}
        else if(infoOpen){event.preventDefault();setInfoOpen(false);moreTrigger.current?.focus();}
        else if(presentation==='focus'){event.preventDefault();onPresentationChange('compact');fullTrigger.current?.focus();}
      }
    };
    document.addEventListener('keydown',handle);return()=>document.removeEventListener('keydown',handle);
  },[fullscreen,immersiveFull,presentation,onPresentationChange,infoOpen,menuOpen]);
  const adjust=(value:number)=>{pan.current={x:0,y:0};setZoom(Math.min(3,Math.max(1,value)));};
  useEffect(()=>{if(!full){pan.current={x:0,y:0};setZoom(1);}},[full]);
  const reconnect=()=>{recoveryAttempts.current=0;setPaused(false);setRetry(value=>value+1);};
  const failLive=()=>{
    setMediaReady(false);setPhase('connecting');
    if(!relay)setRelay(true);else if(!relayFrames)setRelayFrames(true);
    else{setDescriptor(null);setPhase('unavailable');setReason('Tayangan terputus. Coba hubungkan ulang kamera.');}
  };
  async function save(){
    if(saving||downloadAbort.current)return;
    const current=frame.current;
    if(showingCanvas&&current&&Date.now()-current.capturedAt<frameTimeout){
      try{
        setSaveError('');
        downloadCameraFile(current.blob,cameraFilename(camera.id,camera.name,new Date(current.capturedAt),'jpg'));
        setFeedback('Foto siap diunduh');
      }catch{setSaveError('Foto belum dapat diunduh.');}
      return;
    }
    if(phase!=='connected')return;
    const abort=new AbortController();downloadAbort.current=abort;setSaving(true);setSaveError('');
    try{
      const response=await fetch(`/api/stream/${camera.id}?mode=single`,{signal:AbortSignal.any([abort.signal,AbortSignal.timeout(19000)])});
      if(!response.ok)throw new Error('Foto belum dapat diunduh.');const blob=await response.blob();if(!blob.type.startsWith('image/'))throw new Error('Foto belum tersedia.');
      if(abort.signal.aborted)return;
      downloadCameraFile(blob,cameraFilename(camera.id,camera.name,new Date(),'jpg'));
      setFeedback('Foto siap diunduh');
    }catch(error){if(!abort.signal.aborted)setSaveError(error instanceof Error?error.message:'Unduhan gagal.');}
    finally{if(downloadAbort.current===abort)downloadAbort.current=null;if(!abort.signal.aborted)setSaving(false);}
  }
  async function share(){
    const value=window.location.href;
    try{await navigator.clipboard.writeText(value);setCopied(true);setFeedback('Tautan kamera disalin');}
    catch{setShareFallback(value);}
  }
  const status=phase==='connected'&&mediaReady?(relayFrames?'Live foto berkala':'Terhubung'):phase==='connecting'?'Menghubungkan':phase==='paused'?'Dijeda':'Tidak tersedia';
  const isConnected=phase==='connected'&&mediaReady;
  const showLoading=phase==='connecting'||isConnected&&loadingVisible;
  const inlineCapture=desktopList&&!isFullscreen;
  const captureControls=<CameraCaptureControls ready={showingCanvas} available={isConnected||showingCanvas} camera={camera.name} saving={saving} photoMessage={saveError||feedback} onPhoto={()=>void save()} recording={recording} dialogContainer={nativeFull?playerRoot.current:undefined}/>;
  return <div className="camera-player" ref={playerRoot} data-mobile-capture={mobile||undefined} data-inline-capture={inlineCapture||undefined} data-presentation={presentation} data-phase={phase} data-immersive-full={immersiveFull?'true':undefined} role="region" aria-label={`Tayangan ${camera.name}`}>
    <div className="fullscreen-camera-name">
      <span>{camera.name}</span>
      <Button variant="ghost" className="fullscreen-exit-action" aria-label="Keluar layar penuh" onClick={()=>void fullscreen()}><Minimize size={16}/><span>Keluar</span></Button>
    </div>
    <div className={`viewer-stage ${isFullscreen?'is-full':''}`} ref={stage} data-phase={phase}>
      <div className={`video-viewport ${zoom>1?'zoomed':''}`} onDoubleClick={()=>{if(!full){if(desktopList)void fullscreen();else onPresentationChange('focus');}}}
        onPointerDown={event=>{if(zoom<=1||pointer.current)return;pointer.current={x:event.clientX,y:event.clientY,left:pan.current.x,top:pan.current.y};event.currentTarget.setPointerCapture(event.pointerId);}}
        onPointerMove={event=>{if(!pointer.current||!zoomed.current)return;const rect=event.currentTarget.getBoundingClientRect();pan.current={x:Math.max(-rect.width*(zoom-1)/2,Math.min(rect.width*(zoom-1)/2,pointer.current.left+event.clientX-pointer.current.x)),y:Math.max(-rect.height*(zoom-1)/2,Math.min(rect.height*(zoom-1)/2,pointer.current.top+event.clientY-pointer.current.y))};zoomed.current.style.transform=`translate(${pan.current.x}px,${pan.current.y}px) scale(${zoom})`;}}
        onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}} onLostPointerCapture={()=>{pointer.current=null;}}>
        <div className="media-transform" ref={zoomed} style={{transform:`translate(${pan.current.x}px,${pan.current.y}px) scale(${zoom})`}}>
          <canvas ref={canvas} className="live-image ready" hidden={!showingCanvas} style={{display:showingCanvas?'block':'none'}} role="img" aria-label={`Tayangan kamera ${camera.name}`}/>
          {!showingCanvas&&descriptor&&(!relay||!relayFrames||frameUrl)&&<img ref={attachLive} className={`live-image ${mediaReady?'ready':''}`} src={!relay?descriptor.src:relayFrames?frameUrl!:`/api/live/${camera.id}?fps=${fps}&connection=${relaySequence}`} alt={`Tayangan kamera ${camera.name}`} referrerPolicy="no-referrer" draggable={false} onError={failLive} onLoad={()=>{if(live.current?.naturalWidth){setMediaReady(true);setPhase('connected');}}}/>}
        </div>
        <div className={`camera-state-overlay ${isConnected?'is-hidden':''} ${showLoading?'camera-watch-connection':''}`} aria-hidden={isConnected} inert={isConnected}>
          {showLoading?<CameraLoader name={camera.name} sourceReady={descriptor!==null} relay={relay}/>:!isConnected&&<>
          <span className={`camera-state-symbol ${phase==='unavailable'?'is-unavailable':''}`} aria-hidden="true">{phase==='paused'?<Pause size={25}/>:<WifiOff size={26}/>}</span>
          <strong>{phase==='paused'?'Tayangan dijeda':'Kamera belum tersedia'}</strong>
          <span>{phase==='paused'?'Lanjutkan untuk menerima tayangan terbaru.':reason||'Coba hubungkan ulang atau pilih lokasi lain.'}</span>
          {phase==='unavailable'&&<Button className="retry-camera" variant="outline" onClick={reconnect}><RotateCcw size={14}/>Coba lagi</Button>}
          {phase==='paused'&&<Button className="retry-camera" variant="outline" onClick={()=>setPaused(false)}><Play size={14}/>Lanjutkan</Button>}
          </>}
        </div>
        <span className="video-live-badge" data-connected={isConnected}>{isConnected?<><span/>{relayFrames?'FOTO BERKALA':'LIVE'}</>:<><CameraIcon size={11}/>CCTV PUBLIK</>}</span>
        <button type="button" className="stage-fullscreen-action" aria-label={isFullscreen?'Keluar layar penuh':'Buka layar penuh'} onClick={event=>{event.stopPropagation();void fullscreen();}}>{isFullscreen?<Minimize size={16}/>:<Maximize size={16}/>}</button>
        {zoom>1&&<span className="zoom-hint">{Math.round(zoom*100)}% · geser gambar</span>}
        {!mobile&&!inlineCapture&&captureControls}
      </div>
    </div>
    {mobile&&captureControls}
    <div className={`camera-status-line${mobile&&isConnected&&!relayFrames?' sr-only':''}`}><span className="connection-status" data-phase={phase} role="status" aria-live="polite">{phase==='connecting'?<LoaderCircle size={12} className="spin"/>:<span/>}{status}</span><span className="connection-description">{isConnected?(relayFrames?`Pembaruan ${fps===5?'4':'2'} dtk · ${lastFrame}`:'Gambar dari kamera'):phase==='paused'?'Koneksi dihentikan sementara':'Koneksi mengikuti kamera'}</span></div>
    {inlineCapture&&captureControls}
    <div className="camera-main-actions">
      <Button variant="ghost" className="play-action" disabled={phase==='connecting'||phase==='unavailable'} onClick={()=>setPaused(value=>!value)}>{paused||phase==='paused'?<Play size={16}/>:<Pause size={16}/>}<span>{paused||phase==='paused'?'Putar':'Jeda'}</span></Button>
      <Button ref={fullTrigger} variant="outline" className="focus-action" aria-expanded={desktopList?isFullscreen:presentation==='focus'} onClick={()=>{if(isFullscreen||desktopList)void fullscreen();else onPresentationChange(presentation==='focus'?'compact':'focus');}}>{full?<Minimize2 size={16}/>:<Expand size={16}/>}<span>{isFullscreen?'Keluar':desktopList?'Layar penuh':presentation==='focus'?'Kecilkan':'Perbesar'}</span></Button>
      <Button variant="ghost" size="icon" className={`player-favorite ${favorite?'is-favorite':''}`} aria-label={favorite?'Hapus kamera dari favorit':'Simpan kamera ke favorit'} aria-pressed={favorite} title={favorite?'Hapus dari favorit':'Simpan ke favorit'} onClick={onToggleFavorite}><Star size={17} fill={favorite?'currentColor':'none'}/></Button>
      <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen} modal={false}>
        <DropdownMenu.Trigger asChild><Button ref={moreTrigger} variant="ghost" className="camera-more-trigger" aria-label="Detail dan opsi kamera" onPointerDown={()=>setMenuKeyboard(false)} onKeyDown={()=>setMenuKeyboard(true)}><span>Detail</span><ChevronDown className="camera-more-chevron" size={14}/></Button></DropdownMenu.Trigger>
        <DropdownMenu.Portal container={nativeFull?playerRoot.current:undefined}><DropdownMenu.Content className="explorer-menu-content" data-keyboard={menuKeyboard||undefined} align="end" sideOffset={7} collisionPadding={12}>
          <DropdownMenu.Item className="explorer-menu-item" onSelect={()=>void share()}>{copied?<Check size={16}/>:<Share2 size={16}/>}Bagikan tautan</DropdownMenu.Item>
          <DropdownMenu.Item className="explorer-menu-item" disabled={saving||!isConnected} onSelect={()=>void save()}>{saving?<LoaderCircle size={16} className="spin"/>:<Download size={16}/>}Unduh foto terkini</DropdownMenu.Item>
          <DropdownMenu.Item className="explorer-menu-item" onSelect={reconnect}><RotateCcw size={16}/>Hubungkan ulang</DropdownMenu.Item>
          <DropdownMenu.Separator className="explorer-menu-separator"/>
          <DropdownMenu.CheckboxItem className="explorer-menu-item" checked={fps===5} onCheckedChange={checked=>setFps(checked?5:10)}><Radio size={16}/>Hemat data<DropdownMenu.ItemIndicator><Check size={15}/></DropdownMenu.ItemIndicator></DropdownMenu.CheckboxItem>
          <DropdownMenu.Item className="explorer-menu-item" onSelect={()=>setInfoOpen(value=>!value)}><Info size={16}/>Informasi kamera</DropdownMenu.Item>
        </DropdownMenu.Content></DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
    <div className="camera-secondary-content" tabIndex={full||infoOpen?0:-1} role="region" aria-label="Pengaturan dan informasi kamera">
    <div className="focus-tools" hidden={!full}>
      <div><span>Zoom gambar</span><Button variant="ghost" size="icon" aria-label="Perkecil gambar" disabled={zoom<=1} onClick={()=>adjust(zoom-.25)}><ZoomOut size={16}/></Button><Button variant="ghost" className="zoom-value" aria-label="Reset zoom gambar ke 100 persen" onClick={()=>adjust(1)}>{Math.round(zoom*100)}%</Button><Button variant="ghost" size="icon" aria-label="Perbesar gambar" disabled={zoom>=3||!isConnected} onClick={()=>adjust(zoom+.25)}><ZoomIn size={16}/></Button></div>
      <Button variant="ghost" className="native-fullscreen-action" onClick={()=>void fullscreen()}>{isFullscreen?<Minimize size={16}/>:<Maximize size={16}/>}<span>{isFullscreen?'Keluar layar penuh':'Layar penuh'}</span><kbd>F</kbd></Button>
    </div>
    {phase==='unavailable'&&reason&&<p className="camera-error-reason">{reason}</p>}
    <Collapsible.Root open={infoOpen} onOpenChange={setInfoOpen}>
      <Collapsible.Content className="camera-information"><div className="camera-information-heading"><strong>Informasi kamera</strong><button type="button" aria-label="Tutup informasi kamera" onClick={()=>{setInfoOpen(false);moreTrigger.current?.focus();}}><X size={15}/></button></div><dl><div><dt>Nomor kamera</dt><dd>{camera.id}</dd></div><div><dt>Resolusi saat audit</dt><dd>{camera.resolution?`${camera.resolution[0]} × ${camera.resolution[1]}`:'Belum diketahui'}</dd></div><div><dt>Koneksi</dt><dd>{isConnected?(relayFrames?'Foto berkala':relay?'MJPEG kompatibel':'MJPEG langsung'):status}</dd></div><div><dt>Mode data</dt><dd>{fps===5?'Hemat data':'Standar'}</dd></div></dl><p>{camera.position?<MapPin size={14}/>:<TriangleAlert size={14}/>}<span>{positionLabel(camera.positionStatus)}. {camera.position?(camera.positionStatus==='verified'?'Koordinat dipetakan dari referensi area dan peta OpenStreetMap.':'Titik mengikuti katalog sumber Diskominfo.'):'Tayangan tetap bisa dibuka tanpa marker pasti.'}</span></p></Collapsible.Content>
    </Collapsible.Root>
    {shareFallback&&<div className="share-fallback"><label htmlFor={`share-${camera.id}`}>Salin tautan kamera</label><div><Input ref={shareInput} id={`share-${camera.id}`} readOnly value={shareFallback} onFocus={event=>event.target.select()}/><Button variant="ghost" size="icon" aria-label="Tutup tautan kamera" onClick={()=>{setShareFallback('');moreTrigger.current?.focus();}}><X size={15}/></Button></div></div>}
    <p className="player-action-feedback" role="status" aria-live="polite">{feedback}</p>
    </div>
  </div>;
}
