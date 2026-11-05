'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {LazyMotion,m,MotionConfig} from 'motion/react';
import {Popover} from 'radix-ui';
import {Camera as CameraIcon,Check,ChevronUp,CloudRain,Compass,ExternalLink,Info,Map,MapPin,Search,Share2,SlidersHorizontal,TriangleAlert,X} from 'lucide-react';
import type {Drawer} from '@base-ui/react/drawer';
import type {Camera,Position} from '@/lib/catalog';
import type {AlertData,ForecastData,RadarData,RainMapCoverage,WeatherAlert} from '@/lib/weather/types';
import {DEFAULT_DISTRICT,districtByCode,inJombang,JOMBANG_CENTER,nearestCameras,villageByCode,villages} from '@/lib/weather/regions';
import {useCameraHealth} from '@/components/baru/use-camera-health';
import {BrandLogo} from '@/components/brand-logo';
import {ThemeToggle} from '@/components/theme-toggle';
import {useExplorerMobileNav,type MobileTab} from '@/components/mobile-nav';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {AlertPanel,RegionSelector} from './weather-panels';
import {PointForecast,WeatherSymbol} from './point-forecast';
import {RainTimeline} from './rain-timeline';
import {WeatherLoading} from './weather-loading';
import {WeatherEntryLoading,useWeatherEntry} from './weather-entry';
import {WeatherSheet,WEATHER_SNAPS} from './weather-sheet';
import {useWeather,weatherTime} from './use-weather';

const loadFeatures=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const WxMap=dynamic(()=>import('./wx-map'),{ssr:false,loading:()=>null});
const CameraPlayer=dynamic(()=>import('@/components/baru/camera-player').then(module=>module.CameraPlayer),{ssr:false,loading:()=> <WeatherLoading compact label="Menghubungkan CCTV"/>});
const EMPTY_ALERTS:WeatherAlert[]=[],EMPTY_FRAMES:RadarData['frames']=[];
const TABS=[{id:'forecast',label:'Cuaca',Icon:CloudRain},{id:'cameras',label:'CCTV',Icon:CameraIcon},{id:'alerts',label:'Peringatan',Icon:TriangleAlert}] as const;
type Tab=typeof TABS[number]['id'];
const reducedQuery='(prefers-reduced-motion: reduce)';
const readReduced=()=>window.matchMedia(reducedQuery).matches;
const serverReduced=()=>true;
function subscribeReduced(notify:()=>void){const query=window.matchMedia(reducedQuery);query.addEventListener('change',notify);return()=>query.removeEventListener('change',notify);}
function detailSnap(){return window.matchMedia('(max-height:650px)').matches?.9:.52;}

export function WeatherWorkspace({cameras}:{cameras:Camera[]}){
  const reduced=useSyncExternalStore(subscribeReduced,readReduced,serverReduced);
  const [ready,setReady]=useState(false),[desktop,setDesktop]=useState(false),[keyboard,setKeyboard]=useState(false),[visible,setVisible]=useState(true);
  const [mapProgress,setMapProgress]=useState(0);
  const [point,setPoint]=useState<Position>(JOMBANG_CENTER),[label,setLabel]=useState('Pusat Jombang'),[selectedId,setSelectedId]=useState<number|null>(null);
  const [tab,setTab]=useState<Tab>('forecast'),[snap,setSnap]=useState<Drawer.Root.SnapPoint|null>(WEATHER_SNAPS[0]),[sheetOpen,setSheetOpen]=useState(true);
  const [locationOpen,setLocationOpen]=useState(false),[infoOpen,setInfoOpen]=useState(false),[query,setQuery]=useState('');
  const [district,setDistrict]=useState(DEFAULT_DISTRICT),[village,setVillage]=useState(''),[pendingVillage,setPendingVillage]=useState('');
  const [rainEnabled,setRainEnabled]=useState(true),[playing,setPlaying]=useState(false),[frameId,setFrameId]=useState(''),[displayedId,setDisplayedId]=useState(''),[tileError,setTileError]=useState('');
  const [opacity,setOpacity]=useState(.72),[settings,setSettings]=useState(false),[retryTiles,setRetryTiles]=useState(0),[resetMap,setResetMap]=useState(0);
  const [watchId,setWatchId]=useState<number|null>(null),[presentation,setPresentation]=useState<'compact'|'focus'>('compact'),[favorites,setFavorites]=useState<number[]>([]);
  const [notice,setNotice]=useState(''),[shareFallback,setShareFallback]=useState(''),[selectedTime,setSelectedTime]=useState<string|null>(null);
  const [rainCoverage,setRainCoverage]=useState<RainMapCoverage>({frameId:'',state:'loading'});
  const playerHeading=useRef<HTMLHeadingElement>(null),returnFocus=useRef<HTMLElement|null>(null),autoplayInitialized=useRef(false),restoredFrame=useRef('');
  const forecast=useWeather<ForecastData>(ready?`/api/weather/forecast?lat=${point.lat.toFixed(3)}&lng=${point.lng.toFixed(3)}`:null,900000,ready);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,ready);
  const rain=useWeather<RadarData>('/api/weather/radar',60000,ready&&rainEnabled);
  const villageForecast=useWeather<ForecastData>(pendingVillage?`/api/weather/forecast?adm4=${pendingVillage}`:null,1800000,ready&&!!pendingVillage);
  const entry=useWeatherEntry({hydrated:ready,mapProgress,forecastSettled:ready&&!forecast.loading&&!!(forecast.data||forecast.error),alertsSettled:ready&&!alerts.loading&&!!(alerts.data||alerts.error),rainSettled:!rainEnabled||ready&&!rain.loading&&!!(rain.data||rain.error)});
  const frames=rain.data?.frames||EMPTY_FRAMES;
  const frame=frames.find(item=>item.id===frameId)||frames.findLast(item=>item.kind==='past')||null;
  const failedFrames=useRef(new Set<string>());
  const playback=useRef({playing,frames,frame});playback.current={playing,frames,frame};
  const nearby=useMemo(()=>nearestCameras(cameras,point),[cameras,point]);
  const nearbyCameras=useMemo(()=>nearby.map(item=>item.camera),[nearby]);
  const {health,report}=useCameraHealth(nearbyCameras,ready&&tab==='cameras');
  const selected=cameras.find(camera=>camera.id===selectedId)||null,watching=cameras.find(camera=>camera.id===watchId)||null;
  const now=Date.now();
  const activeAlerts=(alerts.data?.alerts||EMPTY_ALERTS).filter(alert=>Date.parse(alert.startsAt)<=now&&Date.parse(alert.expiresAt)>now);
  const current=forecast.data?.current;
  const searched=useMemo(()=>{const term=query.trim().toLocaleLowerCase('id');return cameras.filter(camera=>`${camera.name} ${camera.aliases.join(' ')} ${camera.id}`.toLocaleLowerCase('id').includes(term)).slice(0,20);},[query,cameras]);
  const searchedVillages=useMemo(()=>{const term=query.trim().toLocaleLowerCase('id');return term?villages.filter(item=>`${item.name} ${districtByCode.get(item.district)?.name||''}`.toLocaleLowerCase('id').includes(term)).slice(0,12):[];},[query]);
  const openForecast=useCallback(()=>{setTab('forecast');setSheetOpen(true);setSnap(detailSnap());setWatchId(null);},[]);
  const changeMobileTab=useCallback((value:MobileTab)=>{if(value==='weather')openForecast();},[openForecast]);
  useExplorerMobileNav({active:'weather',onChange:changeMobileTab,hidden:!!watchId&&presentation==='focus'});

  useEffect(()=>{
    const media=window.matchMedia('(min-width:900px)');const resize=()=>setDesktop(media.matches);resize();media.addEventListener('change',resize);
    const read=()=>{
      const params=new URLSearchParams(location.search),id=Number(params.get('camera')),camera=cameras.find(item=>item.id===id);
      const lat=params.get('lat'),lng=params.get('lng'),candidate={lat:Number(lat),lng:Number(lng)};
      const code=params.get('adm4')||'',entry=villageByCode.get(code);
      const chosen=lat!==null&&lng!==null&&lat.trim()&&lng.trim()&&inJombang(candidate)?candidate:camera?.position&&inJombang(camera.position)?camera.position:JOMBANG_CENTER;
      setPoint(chosen);setLabel(camera?.position&&Math.abs(camera.position.lat-chosen.lat)<.001&&Math.abs(camera.position.lng-chosen.lng)<.001?camera.name:entry?entry.name:chosen===JOMBANG_CENTER?'Pusat Jombang':'Titik pilihan di Jombang');
      setSelectedId(camera?.id||null);setVillage(entry?code:'');setDistrict(entry?.district||DEFAULT_DISTRICT);if(entry&&lat===null&&!camera?.position)setPendingVillage(code);
      setRainEnabled(params.get('radar')!=='0');restoredFrame.current=params.get('frame')||'';autoplayInitialized.current=params.get('play')==='0';setPlaying(false);
    };
    read();try{const value=JSON.parse(localStorage.getItem('pantau-jombang:favorites:v1')||'[]');if(Array.isArray(value))setFavorites(value.filter(id=>Number.isInteger(id)&&cameras.some(camera=>camera.id===id)));}catch{}
    const visibility=()=>setVisible(!document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
    setReady(true);window.addEventListener('popstate',read);
    return()=>{media.removeEventListener('change',resize);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('popstate',read);};
  },[cameras]);
  const sharedFrame=playing?'':frame?.id||'';
  useEffect(()=>{
    if(!ready)return;const url=new URL(location.href);url.search='';url.searchParams.set('lat',point.lat.toFixed(5));url.searchParams.set('lng',point.lng.toFixed(5));
    if(selectedId)url.searchParams.set('camera',String(selectedId));if(village)url.searchParams.set('adm4',village);if(!rainEnabled)url.searchParams.set('radar','0');if(sharedFrame)url.searchParams.set('frame',sharedFrame);url.searchParams.set('play',playing?'1':'0');history.replaceState(null,'',url.pathname+url.search);
  },[ready,point,selectedId,village,rainEnabled,sharedFrame,playing]);
  useEffect(()=>{
    if(!frames.length)return;
    setFrameId(id=>frames.some(frame=>frame.id===id)?id:frames.some(frame=>frame.id===restoredFrame.current)?restoredFrame.current:frames.findLast(frame=>frame.kind==='past')!.id);
    if(!autoplayInitialized.current){autoplayInitialized.current=true;const saving=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData;setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!saving);}
  },[frames,reduced]);
  useEffect(()=>{if(reduced)setPlaying(false);},[reduced]);
  useEffect(()=>{
    if(!playing||!visible||!rainEnabled||!rain.data?.enabled||!frame||displayedId!==frame.id||rainCoverage.frameId!==frame.id||rainCoverage.state==='loading'||tileError)return;
    const sequence=frames.filter(item=>item.kind===frame.kind&&!failedFrames.current.has(item.id));
    if(sequence.length<2)return;
    const timer=setTimeout(()=>{const index=sequence.findIndex(item=>item.id===frame.id);setFrameId(sequence[(index+1)%sequence.length].id);},1200);
    return()=>clearTimeout(timer);
  },[playing,visible,rainEnabled,rain.data?.enabled,frame,displayedId,rainCoverage,tileError,frames]);
  useEffect(()=>{
    if(!pendingVillage)return;const result=villageForecast.data;
    if(result?.location&&inJombang(result.location.position)){setPoint(result.location.position);setLabel(result.location.village);setSelectedId(null);setPendingVillage('');setLocationOpen(false);openForecast();setNotice('Prakiraan model ditampilkan untuk sekitar desa pilihan.');}
    else if(villageForecast.error||result?.meta.status==='unavailable'){setNotice('Lokasi desa belum dapat dimuat. Pilih titik di peta atau coba desa lain.');setPendingVillage('');}
  },[pendingVillage,villageForecast.data,villageForecast.error,openForecast]);
  useEffect(()=>{setSelectedTime(null);},[point]);
  useEffect(()=>{if(!watchId)return;playerHeading.current?.focus({preventScroll:true});},[watchId]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer);},[notice]);

  const selectPoint=useCallback((position:Position)=>{setPoint(position);setLabel('Titik pilihan di Jombang');setSelectedId(null);setVillage('');setPendingVillage('');openForecast();},[openForecast]);
  const selectCamera=useCallback((camera:Camera)=>{setSelectedId(camera.id);setVillage('');setPendingVillage('');if(camera.position&&inJombang(camera.position)){setPoint(camera.position);setLabel(camera.name);}else setNotice('Titik kamera belum pasti. Prakiraan tetap mengikuti titik pilihan di peta.');setTab('cameras');setSheetOpen(true);setSnap(detailSnap());setLocationOpen(false);},[]);
  const updateRainCoverage=useCallback((next:RainMapCoverage)=>{setRainCoverage(previous=>previous.frameId===next.frameId&&previous.state===next.state?previous:next);},[]);
  const frameStatus=useCallback((id:string,status:'ready'|'error')=>{
    if(status==='ready'){failedFrames.current.delete(id);setDisplayedId(id);setTileError('');return;}
    failedFrames.current.add(id);
    const current=playback.current,sequence=current.frames.filter(item=>item.kind===current.frame?.kind);
    const index=sequence.findIndex(item=>item.id===id);
    const next=Array.from({length:sequence.length},(_,offset)=>sequence[(index+offset+1)%sequence.length]).find(item=>!failedFrames.current.has(item.id));
    if(current.playing&&next){setFrameId(next.id);setNotice('Frame yang belum siap dilewati. Gambar terakhir tetap ditampilkan.');return;}
    setTileError('Sebagian gambar hujan belum termuat.');setPlaying(false);
  },[]);
  const mapReady=useCallback(()=>setMapProgress(100),[]);
  const mapLoadProgress=useCallback((value:number)=>setMapProgress(previous=>Math.max(previous,value)),[]);
  function chooseTab(value:Tab){setTab(value);setSheetOpen(true);if(!desktop)setSnap(detailSnap());if(value!=='cameras')setWatchId(null);}
  function watch(camera:Camera){returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;selectCamera(camera);setWatchId(camera.id);setPresentation('compact');}
  function closeWatch(){setWatchId(null);requestAnimationFrame(()=>returnFocus.current?.isConnected&&returnFocus.current.focus({preventScroll:true}));}
  function favorite(id:number){const next=favorites.includes(id)?favorites.filter(value=>value!==id):[...favorites,id];setFavorites(next);try{localStorage.setItem('pantau-jombang:favorites:v1',JSON.stringify(next));}catch{}}
  function chooseFrame(id:string){setPlaying(false);setTileError('');setFrameId(id);}
  function togglePlayback(){if(playing){setPlaying(false);return;}failedFrames.current.clear();setTileError('');if(frame?.kind==='past'&&frames.length)setFrameId(frames.find(item=>item.kind==='past')!.id);setPlaying(true);}
  function chooseAlert(alert:WeatherAlert){const camera=cameras.find(item=>item.position&&inJombang(item.position)&&alert.cameraIds.includes(item.id));const position=camera?.position||alert.polygons.flat().find(inJombang);if(position)selectPoint(position);setSnap(WEATHER_SNAPS[0]);setNotice('Wilayah peringatan ditampilkan dengan garis jingga.');}
  async function share(){const url=location.href;try{if(navigator.share){await navigator.share({title:'Cuaca Jombang · Pantau Jombang',url});return;}await navigator.clipboard.writeText(url);setNotice('Tautan lokasi cuaca disalin.');}catch(error){if(error instanceof DOMException&&error.name==='AbortError')return;setShareFallback(url);setInfoOpen(true);}}
  const compact=!desktop&&(!sheetOpen||snap===WEATHER_SNAPS[0]);
  const rainError=tileError||rain.error||(rain.data?.meta.status==='unavailable'?rain.data.meta.message||'Estimasi hujan belum tersedia.':'');
  const tabIndex=TABS.findIndex(item=>item.id===tab);

  return <LazyMotion features={loadFeatures} strict><MotionConfig reducedMotion={reduced?'always':'never'}><div className="wx-app explorer-desktop-upgrade" data-sheet-peek={compact} data-sheet-open={desktop||sheetOpen} data-keyboard={keyboard} data-viewer-focus={watching&&presentation==='focus'||undefined} onPointerDownCapture={()=>setKeyboard(false)} onKeyDownCapture={()=>setKeyboard(true)}>
    <div className="wx-entry-underlay" inert={entry.visible} aria-hidden={entry.visible||undefined}>
    <a className="skip-link" href="#wx-weather-panel" onClick={()=>{setSheetOpen(true);setSnap(.9);}}>Langsung ke informasi cuaca</a>
    <header className="wx-header"><Link href="/" className="wx-brand" aria-label="Pantau Jombang, beranda"><BrandLogo size="compact" noTagline/><span className="wx-brand-caption">LANGIT & SUDUT KOTA<small>Jombang, Jawa Timur</small></span></Link><nav className="wx-header-nav" aria-label="Navigasi utama"><Link href="/pantau" prefetch={false}><Map size={16}/>Peta</Link><Link href="/pantau?view=list" prefetch={false}><CameraIcon size={16}/>Kamera</Link><Link href="/cuaca" aria-current="page"><CloudRain size={16}/>Cuaca</Link></nav><div className="wx-header-actions"><button type="button" onClick={()=>void share()} aria-label="Bagikan lokasi cuaca"><Share2 size={17}/></button><button type="button" onClick={()=>setInfoOpen(true)} aria-label="Informasi sumber cuaca"><Info size={17}/></button><ThemeToggle/></div></header>
    <main className="wx-workspace" aria-label="Cuaca dan peta Jombang">
      <WxMap cameras={cameras} showCameras={tab==='cameras'} point={point} health={health} alerts={alerts.data?.alerts||EMPTY_ALERTS} frames={frames} frame={frame} rainEnabled={rainEnabled&&!!rain.data?.enabled} preload={playing&&visible} opacity={opacity} desktop={desktop} reset={resetMap} retry={retryTiles} onPoint={selectPoint} onCamera={selectCamera} onFrameStatus={frameStatus} onRainCoverage={updateRainCoverage} onReady={mapReady} onLoadProgress={mapLoadProgress}/>
      <p className="wx-map-pick-hint"><MapPin size={13}/>Sentuh peta untuk cek cuaca di titik lain</p>
      <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
        <DialogTrigger asChild><button type="button" className="wx-location-search" aria-label="Cari lokasi cuaca"><span className="wx-location-symbol"><MapPin size={20}/></span><span><small>CUACA DI SEKITAR</small><strong>{label}</strong></span><Search size={18}/></button></DialogTrigger>
        <DialogContent className="wx-location-dialog" closeLabel="Tutup pencarian lokasi">
          <DialogTitle>Pilih lokasi cuaca</DialogTitle><DialogDescription>Sentuh titik di peta, atau cari desa dan kecamatan di Jombang.</DialogDescription>
          <div className="wx-search-field"><Search size={18}/><Input type="search" aria-label={tab==='cameras'?'Cari lokasi atau CCTV':'Cari desa atau kecamatan'} placeholder={tab==='cameras'?'Cari lokasi atau kamera…':'Cari desa atau kecamatan…'} maxLength={120} value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <button type="button" className="wx-center-location" onClick={()=>{selectPoint(JOMBANG_CENTER);setLabel('Pusat Jombang');setLocationOpen(false);setResetMap(value=>value+1);}}><Compass size={18}/><span>Pusat Jombang<small>Kembali ke pusat kota</small></span></button>
          {tab==='cameras'?<div className="wx-location-results">{searched.map(camera=><button type="button" key={camera.id} onClick={()=>selectCamera(camera)}><span className="wx-result-icon"><CameraIcon size={17}/></span><span><strong>{camera.name}</strong><small>{camera.category}{camera.position?'':' · titik belum pasti'}</small></span>{selectedId===camera.id&&<Check size={16}/>}</button>)}{!searched.length&&<p className="weather-muted">Tidak ada kamera yang cocok. Coba nama lain.</p>}</div>:query.trim()?<div className="wx-location-results">{searchedVillages.map(item=><button type="button" key={item.code} onClick={()=>{setVillage(item.code);setDistrict(item.district);setPendingVillage(item.code);}}><span className="wx-result-icon"><MapPin size={17}/></span><span><strong>{item.name}</strong><small>Kecamatan {districtByCode.get(item.district)?.name}</small></span>{pendingVillage===item.code&&<Check size={16}/>}</button>)}{!searchedVillages.length&&<p className="weather-muted">Desa belum ditemukan. Coba nama kecamatan atau pilih langsung di peta.</p>}</div>:null}
          <details className="wx-village-disclosure" open={!query.trim()}><summary>Pilih kecamatan dan desa</summary><RegionSelector district={district} village={village} onDistrict={value=>{setDistrict(value);setVillage('');setPendingVillage('');}} onVillage={value=>{setVillage(value);setPendingVillage(value);}}/></details>
          {pendingVillage&&<WeatherLoading compact label="Mencari lokasi desa"/>}
        </DialogContent>
      </Dialog>
      <div className="wx-map-tools"><button type="button" aria-label="Kembali ke lokasi pilihan" title="Lokasi pilihan" onClick={()=>setResetMap(value=>value+1)}><Compass size={19}/></button><Popover.Root open={settings} onOpenChange={setSettings}><Popover.Trigger asChild><button type="button" aria-label="Pengaturan lapisan hujan"><SlidersHorizontal size={19}/></button></Popover.Trigger><Popover.Portal><Popover.Content className="wx-layer-settings" side="left" align="start" sideOffset={10} aria-label="Pengaturan lapisan hujan"><strong>Lapisan estimasi hujan</strong><label>Transparansi<input type="range" min={.25} max={1} step={.05} value={opacity} onChange={event=>setOpacity(Number(event.target.value))}/></label><p>Warna asli dari LibreWXR. Area kosong belum memastikan kondisi kering.</p></Popover.Content></Popover.Portal></Popover.Root></div>
      <button type="button" className="wx-alert-pill" data-warning={activeAlerts.length>0} onClick={()=>chooseTab('alerts')}><TriangleAlert size={14}/>{!ready||alerts.loading&&!alerts.data?'Memeriksa peringatan':activeAlerts.length?`${activeAlerts.length} peringatan aktif`:alerts.data?.meta.status==='available'?'Peringatan BMKG':'Status peringatan belum pasti'}</button>
      <div className="wx-rain-player" inert={!desktop&&!compact}><RainTimeline data={rain.data} coverage={rainCoverage} frame={frame} displayedId={displayedId} playing={playing&&visible} enabled={rainEnabled} error={rainError} onPlay={togglePlayback} onFrame={chooseFrame} onEnabled={()=>{setRainEnabled(value=>!value);setPlaying(false);}} onRetry={()=>{failedFrames.current.clear();rain.retry();setRetryTiles(value=>value+1);setTileError('');}}/></div>
      <WeatherSheet desktop={desktop} open={sheetOpen} onOpenChange={setSheetOpen} snap={snap} onSnapChange={setSnap} title="Cuaca sekitar lokasi pilihan" description="Prakiraan model dan peringatan BMKG. Tarik panel ke bawah untuk menutup; buka kembali lewat menu Cuaca." header={<>
        <div id="wx-weather-panel" className="wx-sheet-summary"><div><span className="weather-eyebrow">CUACA LOKASI PILIHAN</span><h1>Langit di sekitarmu.</h1><p>{label==='Titik pilihan di Jombang'?`${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`:label}</p></div><span className="wx-peek-temperature">{current?.temperature===null||current?.temperature===undefined?<CloudRain size={30}/>:<>{Math.round(current.temperature)}<sup>°</sup></>}</span><button className="wx-expand-sheet" type="button" aria-label={compact?'Perluas informasi cuaca':'Ringkas informasi cuaca'} onClick={()=>setSnap(compact?detailSnap():WEATHER_SNAPS[0])}><ChevronUp size={18}/></button></div>
        <div className="wx-tabs" role="tablist" aria-label="Informasi sekitar lokasi"><m.span className="wx-tab-indicator" aria-hidden="true" initial={false} animate={{transform:`translateX(${tabIndex*100}%)`}} transition={{duration:keyboard||reduced?0:.18,ease:[.23,1,.32,1]}}/>{TABS.map(({id,label,Icon})=><button type="button" role="tab" id={`wx-tab-${id}`} aria-controls={`wx-panel-${id}`} aria-selected={tab===id} tabIndex={tab===id?0:-1} key={id} onClick={()=>chooseTab(id)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const index=event.key==='Home'?0:event.key==='End'?2:(tabIndex+(event.key==='ArrowRight'?1:2))%3;setTab(TABS[index].id);setSnap(detailSnap());document.getElementById(`wx-tab-${TABS[index].id}`)?.focus();}}><Icon size={15}/>{label}{id==='alerts'&&activeAlerts.length>0&&<i>{activeAlerts.length}</i>}</button>)}</div>
        </>}>
        <div className="wx-sheet-scroll"><section role="tabpanel" id="wx-panel-forecast" aria-labelledby="wx-tab-forecast" hidden={tab!=='forecast'}><PointForecast data={forecast.data} loading={forecast.loading} error={forecast.error} onRetry={forecast.retry} selectedTime={selectedTime} onTime={setSelectedTime}/></section>
          <section role="tabpanel" id="wx-panel-cameras" aria-labelledby="wx-tab-cameras" hidden={tab!=='cameras'}><div className="wx-section-heading"><h2>Lihat kondisi jalannya</h2><span>Radius 5 km</span></div><p className="wx-panel-note">Maksimal tiga kamera terdekat. Kondisi setiap sudut bisa berbeda.</p>{!nearby.length&&<div className="wx-empty"><CameraIcon size={30}/><h3>Belum ada CCTV di sekitar</h3><p>Tidak ada titik kamera pasti dalam radius 5 km. Coba titik lain di peta.</p></div>}{nearby.map(({camera,distance})=><article className="wx-nearby-card" key={camera.id}><span className="wx-nearby-icon"><CameraIcon size={20}/></span><div><h3>{camera.name}</h3><p>{distance<.1?'<0,1':distance.toLocaleString('id-ID',{maximumFractionDigits:1})} km · {camera.category}</p><span className="wx-camera-availability" data-online={health[camera.id]?.status==='connected'}><i/>{health[camera.id]?.status==='connected'?'Terhubung saat dicek':health[camera.id]?.status==='unavailable'?'Tidak tersedia saat dicek':'Koneksi belum dipastikan'}</span><button type="button" className="wx-camera-open" onClick={()=>watch(camera)}>Lihat CCTV<ExternalLink size={13}/></button></div></article>)}{selected&&!nearby.some(item=>item.camera.id===selected.id)&&<article className="wx-nearby-card"><CameraIcon size={22}/><div><h3>{selected.name}</h3><p>Kamera pilihan · titik di luar rekomendasi atau belum pasti</p><button type="button" className="wx-camera-open" onClick={()=>watch(selected)}>Lihat CCTV<ExternalLink size={13}/></button></div></article>}<p className="wx-model-note">Jarak garis lurus. Koordinat mengikuti sumber dan belum seluruhnya diverifikasi di lapangan. CCTV: Diskominfo Kabupaten Jombang.</p></section>
          <section role="tabpanel" id="wx-panel-alerts" aria-labelledby="wx-tab-alerts" hidden={tab!=='alerts'}><AlertPanel data={alerts.data} loading={!ready||alerts.loading} error={alerts.error} onRetry={alerts.retry} onChoose={chooseAlert}/></section>
          <div className="wx-panel-footer"><span><i/>Jombang, lebih dekat.</span><button type="button" onClick={()=>setInfoOpen(true)}>Tentang data<Info size={12}/></button></div>
        </div>
      </WeatherSheet>
      {watching&&<section className="wx-camera-viewer" data-presentation={presentation} role="region" aria-label={`Tayangan CCTV ${watching.name}`} onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();if(presentation==='focus')setPresentation('compact');else closeWatch();}}}><div className="wx-viewer-heading"><div><span className="weather-eyebrow">LIHAT KONDISI LANGSUNG</span><h2 ref={playerHeading} tabIndex={-1}>{watching.name}</h2></div><button type="button" aria-label="Tutup tayangan CCTV" onClick={closeWatch}><X size={18}/></button></div><CameraPlayer key={watching.id} camera={watching} presentation={presentation} onPresentationChange={setPresentation} onHealthChange={report} favorite={favorites.includes(watching.id)} onToggleFavorite={()=>favorite(watching.id)}/><p className="wx-model-note">Tayangan kamera dan waktu estimasi hujan dapat berbeda.</p></section>}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}><DialogContent className="wx-info-dialog" closeLabel="Tutup informasi data"><DialogTitle>Langit, peta, dan sumbernya.</DialogTitle><DialogDescription>Tiga informasi berbeda untuk melihat Jombang dengan konteks yang jelas.</DialogDescription><div className="wx-source-list"><article><CloudRain size={21}/><div><h3>Peta estimasi hujan</h3><p>LibreWXR menggabungkan pengamatan radar, estimasi satelit, dan model. Untuk Jombang, tampilan ini tidak dijanjikan sebagai radar darat. Riwayat dan prakiraan pendek memiliki label waktu berbeda.</p><a href="https://librewxr.net/" target="_blank" rel="noopener noreferrer">LibreWXR<ExternalLink size={12}/></a><span> · </span><a href="https://registry.opendata.aws/noaa-ghe/" target="_blank" rel="noopener noreferrer">NOAA Enterprise Rain Rate</a></div></article><article><Compass size={21}/><div><h3>Prakiraan sekitar titik pilihan</h3><p>Open-Meteo menggunakan model cuaca. Koordinat kamera menentukan area permintaan, bukan jaminan hujan tepat di kamera. Peluang hujan berlaku untuk jam prakiraan.</p><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo · CC BY 4.0<ExternalLink size={12}/></a></div></article><article><TriangleAlert size={21}/><div><h3>Peringatan resmi</h3><p>Peringatan dini cuaca berasal dari feed CAP BMKG. Data gagal dimuat tidak berarti tidak ada peringatan.</p><a href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber: BMKG<ExternalLink size={12}/></a></div></article></div><p className="wx-model-note">Area kosong pada peta belum memastikan tidak hujan. Tidak ada penentuan banjir atau jalan aman dari warna peta. Batas wilayah: <a href="https://github.com/cahyadsn/wilayah" target="_blank" rel="noopener noreferrer">Cahya DSN / Kemendagri 2022, MIT</a>.</p>{shareFallback&&<label className="wx-share-fallback">Salin tautan lokasi<Input readOnly value={shareFallback} onFocus={event=>event.target.select()}/></label>}</DialogContent></Dialog>
      {notice&&<div className="wx-notice" role="status" aria-live="polite"><Check size={15}/>{notice}</div>}
      <span className="wx-map-credit">ESTIMASI HUJAN · LIBREWXR / NOAA / OPEN-METEO</span>
    </main>
    </div>
    {entry.visible&&<WeatherEntryLoading progress={entry.progress} status={entry.status} leaving={entry.leaving} onSkip={entry.dismiss}/>}
  </div></MotionConfig></LazyMotion>;
}
