'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {LazyMotion,m,MotionConfig} from 'motion/react';
import {Popover} from 'radix-ui';
import {
  Camera as CameraIcon,
  Check,
  ChevronUp,
  CloudRain,
  Compass,
  Crosshair,
  Droplets,
  ExternalLink,
  Info,
  LoaderCircle,
  LocateFixed,
  Map,
  MapPin,
  MoreHorizontal,
  PanelLeftClose,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import type {Camera,Position} from '@/lib/catalog';
import type {AlertData,ForecastData,RadarData,RainMapCoverage,WeatherAlert} from '@/lib/weather/types';
import {DEFAULT_DISTRICT,districtByCode,inJombang,JOMBANG_CENTER,villageByCode,villages} from '@/lib/weather/regions';
import {describeJombangPoint,formatDistanceKm,POPULAR_JOMBANG_SPOTS} from '@/lib/weather/location-label';
import {evaluateAlertImpact,summarizeWeatherForHumans} from '@/lib/weather/plain-language';
import {BrandLogo} from '@/components/brand-logo';
import {ThemeToggle} from '@/components/theme-toggle';
import {useExplorerMobileNav,type MobileTab} from '@/components/mobile-nav';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {WeatherLoading} from '@/components/weather/weather-loading';
import {WeatherEntryLoading,useWeatherEntry} from '@/components/weather/weather-entry';
import {AlertPanel} from './weather-alert-panel';
import {LocationRegionSelector} from './location-region-selector';
import {LocationDialog} from './location-dialog';
import {PointForecast} from './point-forecast';
import {RainTimeline,RainTimeControls} from './rain-timeline';
import {WeatherSheet,type WeatherSheetPosition} from './weather-sheet';
import {useWeather} from './use-weather';
import {useCurrentLocation} from './use-current-location';
import {CurrentLocationStatus} from './current-location';
import {QuickLocationPrompt} from './quick-location-prompt';
import {MapRainLegend} from './map-rain-legend';
import './current-location.css';

const loadFeatures=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const WxMap=dynamic(()=>import('./wx-map'),{ssr:false,loading:()=>null});
const EMPTY_ALERTS:WeatherAlert[]=[],EMPTY_FRAMES:RadarData['frames']=[];
const PROMPT_DISMISS_KEY='pantau-jombang:cuaca-prompt-v2';
const TABS=[
  {id:'forecast',label:'Cuaca',Icon:CloudRain},
  {id:'rain',label:'Peta Hujan',Icon:Droplets},
  {id:'alerts',label:'Peringatan',Icon:TriangleAlert},
] as const;
type Tab=typeof TABS[number]['id'];

const reducedQuery='(prefers-reduced-motion: reduce)';
const readReduced=()=>window.matchMedia(reducedQuery).matches;
const serverReduced=()=>true;
function subscribeReduced(notify:()=>void){
  const query=window.matchMedia(reducedQuery);
  query.addEventListener('change',notify);
  return()=>query.removeEventListener('change',notify);
}

export function WeatherWorkspace({cameras}:{cameras:Camera[]}){
  const reduced=useSyncExternalStore(subscribeReduced,readReduced,serverReduced);
  const [ready,setReady]=useState(false);
  const [desktop,setDesktop]=useState(false);
  const [keyboard,setKeyboard]=useState(false);
  const [visible,setVisible]=useState(true);
  const [mapProgress,setMapProgress]=useState(0);

  const [point,setPoint]=useState<Position>(JOMBANG_CENTER);
  const [customLabel,setCustomLabel]=useState<string|null>('Pusat Jombang');
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const [tab,setTab]=useState<Tab>('forecast');
  const [sheetPosition,setSheetPosition]=useState<WeatherSheetPosition>('peek');
  const [collapsed,setCollapsed]=useState(false);
  const [locationOpen,setLocationOpen]=useState(false);
  const [infoOpen,setInfoOpen]=useState(false);
  const [promptOpen,setPromptOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [district,setDistrict]=useState(DEFAULT_DISTRICT);
  const [village,setVillage]=useState('');
  const [pendingVillage,setPendingVillage]=useState('');
  const [rainEnabled,setRainEnabled]=useState(true);
  const [playing,setPlaying]=useState(false);
  const [frameId,setFrameId]=useState('');
  const [displayedId,setDisplayedId]=useState('');
  const [tileError,setTileError]=useState('');
  const [playbackSpeed,setPlaybackSpeed]=useState(1);
  const [opacity,setOpacity]=useState(.78);
  const [settings,setSettings]=useState(false);
  const [retryTiles,setRetryTiles]=useState(0);
  const [resetMap,setResetMap]=useState(0);
  const [showPickHint,setShowPickHint]=useState(true);
  const [notice,setNotice]=useState('');
  const [shareFallback,setShareFallback]=useState('');
  const [selectedTime,setSelectedTime]=useState<string|null>(null);
  const [rainCoverage,setRainCoverage]=useState<RainMapCoverage>({frameId:'',state:'loading'});

  const gps=useCurrentLocation(visible);
  const gpsInRegion=!!gps.fix&&inJombang(gps.fix);
  const hadInitialUrlLocation=useRef(false);
  const promptDecided=useRef(false);
  const autoplayInitialized=useRef(false);
  const restoredFrame=useRef('');
  const followLatest=useRef(true);

  const forecastUrl=ready
    ?`/api/weather/bmkg-point?lat=${point.lat.toFixed(4)}&lng=${point.lng.toFixed(4)}${village?`&adm4=${encodeURIComponent(village)}`:''}`
    :null;
  const forecast=useWeather<ForecastData>(forecastUrl,900000,ready);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,ready);
  const rain=useWeather<RadarData>('/api/weather/bmkg-radar',60000,ready&&rainEnabled);
  const villageForecast=useWeather<ForecastData>(pendingVillage?`/api/weather/bmkg-point?adm4=${encodeURIComponent(pendingVillage)}`:null,1800000,ready&&!!pendingVillage);
  const entry=useWeatherEntry({
    hydrated:ready,
    mapProgress,
    forecastSettled:ready&&!forecast.loading&&!!(forecast.data||forecast.error),
    alertsSettled:ready&&!alerts.loading&&!!(alerts.data||alerts.error),
    rainSettled:!rainEnabled||ready&&!rain.loading&&!!(rain.data||rain.error),
  });

  const frames=rain.data?.frames||EMPTY_FRAMES;
  const latestPastFrame=frames.findLast(item=>item.kind==='past')||null;
  const frame=frames.find(item=>item.id===frameId)||latestPastFrame;
  const failedFrames=useRef(new Set<string>());
  const playback=useRef({playing,frames,frame});
  playback.current={playing,frames,frame};

  const placeInfo=useMemo(()=>describeJombangPoint(point,cameras),[point,cameras]);
  const gpsActiveLocked=gps.enabled&&gps.fresh&&!!gps.fix&&gpsInRegion;
  const displayLabel=gpsActiveLocked
    ?placeInfo.gpsLabel
    :customLabel||placeInfo.areaLabel;

  const nearbyCamera=placeInfo.nearestCamera;
  const cameraMapHref=nearbyCamera?`/pantau?camera=${nearbyCamera.camera.id}`:'/pantau';

  const now=Date.now();
  const activeAlerts=useMemo(
    ()=>(alerts.data?.alerts||EMPTY_ALERTS).filter(alert=>Date.parse(alert.startsAt)<=now&&Date.parse(alert.expiresAt)>now),
    [alerts.data?.alerts,now],
  );
  const alertImpact=useMemo(()=>evaluateAlertImpact(point,activeAlerts),[point,activeAlerts]);

  const current=forecast.data?.current;
  const slotWindowMs=(forecast.data?.intervalMinutes??180)*60000;
  const upcomingSlots=useMemo(
    ()=>(forecast.data?.slots||[]).filter(slot=>Date.parse(slot.time)+slotWindowMs>now),
    [forecast.data?.slots,slotWindowMs,now],
  );
  const humanSummary=useMemo(
    ()=>summarizeWeatherForHumans({
      current,
      satelliteRain:forecast.data?.satelliteRain,
      upcomingSlots,
      alertImpact,
      now,
    }),
    [current,forecast.data?.satelliteRain,upcomingSlots,alertImpact,now],
  );

  const searchedVillages=useMemo(()=>{
    const term=query.trim().toLocaleLowerCase('id');
    return term
      ?villages.filter(item=>`${item.name} ${districtByCode.get(item.district)?.name||''}`.toLocaleLowerCase('id').includes(term)).slice(0,12)
      :[];
  },[query]);

  const changeSheetPosition=useCallback((next:WeatherSheetPosition)=>{
    setSheetPosition(next);
    if(next==='peek'&&document.activeElement?.closest('.wx-sheet-content,.wx-tabs')){
      requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.wx-expand-sheet')?.focus({preventScroll:true}));
    }
  },[]);

  const openForecast=useCallback(()=>{setTab('forecast');setCollapsed(false);setSheetPosition('half');},[]);
  const changeMobileTab=useCallback((value:MobileTab)=>{if(value==='weather')openForecast();},[openForecast]);
  useExplorerMobileNav({active:'weather',onChange:changeMobileTab,hidden:false});

  useEffect(()=>{
    const media=window.matchMedia('(min-width:900px)');
    const resize=()=>setDesktop(media.matches);
    resize();
    media.addEventListener('change',resize);

    const read=()=>{
      gps.stop();
      const params=new URLSearchParams(location.search);
      const id=Number(params.get('camera'));
      const camera=cameras.find(item=>item.id===id);
      const lat=params.get('lat'),lng=params.get('lng');
      const candidate={lat:Number(lat),lng:Number(lng)};
      const code=params.get('adm4')||'',villageEntry=villageByCode.get(code);
      const hasValidCoords=lat!==null&&lng!==null&&lat.trim()!==''&&lng.trim()!==''&&inJombang(candidate);
      const isDefaultCenter=hasValidCoords&&Math.abs(candidate.lat-JOMBANG_CENTER.lat)<.0005&&Math.abs(candidate.lng-JOMBANG_CENTER.lng)<.0005;
      // Only treat URL as an explicit shared location if it points away from default center or specifies a camera/village.
      hadInitialUrlLocation.current=(hasValidCoords&&!isDefaultCenter)||!!camera?.position||!!villageEntry;

      const chosen=hasValidCoords
        ?candidate
        :camera?.position&&inJombang(camera.position)
          ?camera.position
          :JOMBANG_CENTER;
      setPoint(chosen);
      setCustomLabel(
        camera?.position&&Math.abs(camera.position.lat-chosen.lat)<.001&&Math.abs(camera.position.lng-chosen.lng)<.001
          ?camera.name
          :villageEntry
            ?villageEntry.name
            :chosen===JOMBANG_CENTER||isDefaultCenter
              ?'Pusat Jombang'
              :null,
      );
      setSelectedId(camera?.id||null);
      setVillage(villageEntry?code:'');
      setDistrict(villageEntry?.district||DEFAULT_DISTRICT);
      if(villageEntry&&lat===null&&!camera?.position)setPendingVillage(code);
      setRainEnabled(params.get('radar')!=='0');
      restoredFrame.current=params.get('frame')||'';
      followLatest.current=!restoredFrame.current;
      autoplayInitialized.current=params.get('play')==='0';
      setPlaying(false);
    };
    read();

    const visibility=()=>setVisible(!document.hidden);
    visibility();
    document.addEventListener('visibilitychange',visibility);
    setReady(true);
    window.addEventListener('popstate',read);
    return()=>{
      media.removeEventListener('change',resize);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('popstate',read);
    };
  },[cameras,gps.stop]);

  // Auto-hide the map tap hint after a short moment so the map stays clean.
  useEffect(()=>{
    if(!showPickHint)return;
    const timer=setTimeout(()=>setShowPickHint(false),6500);
    return()=>clearTimeout(timer);
  },[showPickHint]);

  // Quick Location Prompt orchestration:
  // - Reliably appears once per tab session after the entry screen clears.
  // - Skips only if URL points to a specific non-default location or user already dismissed it in this session.
  // - If geolocation permission is already 'granted', auto-locates seamlessly without a modal.
  useEffect(()=>{
    if(!ready||entry.visible||promptDecided.current)return;
    if(hadInitialUrlLocation.current){
      promptDecided.current=true;
      return;
    }
    let dismissed=false;
    try{dismissed=sessionStorage.getItem(PROMPT_DISMISS_KEY)==='1';}catch{dismissed=false;}
    if(dismissed){
      promptDecided.current=true;
      return;
    }
    if(gps.permission==='granted'){
      promptDecided.current=true;
      gps.activate();
      return;
    }
    const timer=setTimeout(()=>{
      if(promptDecided.current)return;
      promptDecided.current=true;
      setPromptOpen(true);
    },220);
    return()=>clearTimeout(timer);
  },[ready,entry.visible,gps.permission,gps.activate]);

  const wasGpsLockedRef=useRef(false);
  // Close the Quick Location Prompt smoothly ONLY when GPS newly transitions to locked while the prompt is open.
  useEffect(()=>{
    const newlyLocked=gpsActiveLocked&&!wasGpsLockedRef.current;
    wasGpsLockedRef.current=gpsActiveLocked;
    if(!promptOpen||!newlyLocked)return;
    try{sessionStorage.setItem(PROMPT_DISMISS_KEY,'1');}catch{}
    const timer=setTimeout(()=>{
      setPromptOpen(false);
      setNotice(`Cuaca disesuaikan ke ${placeInfo.gpsLabel}.`);
    },450);
    return()=>clearTimeout(timer);
  },[promptOpen,gpsActiveLocked,placeInfo.gpsLabel]);

  const sharedFrame=playing||!frame||frame.id===latestPastFrame?.id?'':frame.id;
  useEffect(()=>{
    if(!ready)return;
    const url=new URL(location.href);
    url.search='';
    const atDefaultCenter=Math.abs(point.lat-JOMBANG_CENTER.lat)<.0005&&Math.abs(point.lng-JOMBANG_CENTER.lng)<.0005&&!selectedId&&!village;
    if(!atDefaultCenter){
      url.searchParams.set('lat',point.lat.toFixed(5));
      url.searchParams.set('lng',point.lng.toFixed(5));
    }
    if(selectedId)url.searchParams.set('camera',String(selectedId));
    if(village)url.searchParams.set('adm4',village);
    if(!rainEnabled)url.searchParams.set('radar','0');
    if(sharedFrame)url.searchParams.set('frame',sharedFrame);
    if(!atDefaultCenter||playing)url.searchParams.set('play',playing?'1':'0');
    history.replaceState(null,'',url.pathname+url.search);
  },[ready,point,selectedId,village,rainEnabled,sharedFrame,playing]);

  useEffect(()=>{
    if(!frames.length)return;
    const latestId=frames.findLast(item=>item.kind==='past')?.id||frames[frames.length-1].id;
    setFrameId(id=>{
      if(followLatest.current)return latestId;
      if(frames.some(item=>item.id===id))return id;
      if(restoredFrame.current&&frames.some(item=>item.id===restoredFrame.current))return restoredFrame.current;
      followLatest.current=true;
      return latestId;
    });
    const pastCount=frames.filter(item=>item.kind==='past').length;
    if(!autoplayInitialized.current){
      autoplayInitialized.current=true;
      const saving=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData;
      setPlaying(pastCount>1&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&!saving);
    }
  },[frames,reduced]);

  useEffect(()=>{if(reduced)setPlaying(false);},[reduced]);

  useEffect(()=>{
    if(!playing||!visible||!rainEnabled||!rain.data?.enabled||!frame||displayedId!==frame.id||rainCoverage.frameId!==frame.id||rainCoverage.state==='loading'||tileError)return;
    const sequence=frames.filter(item=>item.kind===frame.kind&&!failedFrames.current.has(item.id));
    if(sequence.length<2)return;
    const timer=setTimeout(()=>{
      const index=sequence.findIndex(item=>item.id===frame.id);
      setFrameId(sequence[(index+1)%sequence.length].id);
    },1200/playbackSpeed);
    return()=>clearTimeout(timer);
  },[playing,visible,rainEnabled,rain.data?.enabled,frame,displayedId,rainCoverage,tileError,frames,playbackSpeed]);

  useEffect(()=>{
    if(!pendingVillage)return;
    const result=villageForecast.data;
    if(result?.location&&inJombang(result.location.position)){
      setPoint(result.location.position);
      setCustomLabel(`${result.location.village}, ${result.location.district}`);
      setSelectedId(null);
      setPendingVillage('');
      setLocationOpen(false);
      openForecast();
      setNotice(`Cuaca BMKG ditampilkan untuk ${result.location.village}.`);
    }else if(villageForecast.error||result?.meta.status==='unavailable'){
      setNotice('Lokasi desa belum dapat dimuat. Pilih titik di peta atau coba desa lain.');
      setPendingVillage('');
    }
  },[pendingVillage,villageForecast.data,villageForecast.error,openForecast]);

  useEffect(()=>{setSelectedTime(null);},[point]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),4800);return()=>clearTimeout(timer);},[notice]);

  useEffect(()=>{
    const fix=gps.fix;
    if(!gps.enabled||!gps.fresh||!fix||!gpsInRegion)return;
    setPoint(previous=>Math.abs(previous.lat-fix.lat)<.00001&&Math.abs(previous.lng-fix.lng)<.00001?previous:{lat:fix.lat,lng:fix.lng});
    setCustomLabel(null);
    setSelectedId(null);
    setVillage('');
    setPendingVillage('');
  },[gps.enabled,gps.fix,gps.fresh,gpsInRegion]);

  function dismissPrompt(){
    try{sessionStorage.setItem(PROMPT_DISMISS_KEY,'1');}catch{}
    setPromptOpen(false);
  }

  function handleActivateLocation(){
    gps.activate();
  }

  function handleRequestLocationUx(){
    if(gpsActiveLocked){
      setResetMap(v=>v+1);
      setNotice('Peta dipusatkan ke lokasimu.');
      return;
    }
    if(gps.permission==='granted'){
      gps.activate();
      return;
    }
    // Show the friendly 1-tap GPS prompt so users understand permission & never have to type village/district.
    setPromptOpen(true);
  }

  function handleToggleLocation(){
    if(gps.enabled){
      gps.stop();
      setNotice('Mode Lokasiku dimatikan.');
      return;
    }
    handleRequestLocationUx();
  }

  function handleLocationFromDialog(){
    setLocationOpen(false);
    if(gps.permission==='granted'){
      gps.activate();
      setNotice('Mencari posisi akuratmu…');
      return;
    }
    setPromptOpen(true);
  }

  const selectPoint=useCallback((position:Position,explicitLabel?:string)=>{
    gps.stop();
    setShowPickHint(false);
    setPoint(position);
    setCustomLabel(explicitLabel??null);
    setSelectedId(null);
    setVillage('');
    setPendingVillage('');
    setTab('forecast');
  },[gps.stop]);

  const updateRainCoverage=useCallback((next:RainMapCoverage)=>{
    setRainCoverage(previous=>previous.frameId===next.frameId&&previous.state===next.state?previous:next);
  },[]);

  const frameStatus=useCallback((id:string,status:'ready'|'error')=>{
    if(status==='ready'){failedFrames.current.delete(id);setDisplayedId(id);setTileError('');return;}
    failedFrames.current.add(id);
    const cur=playback.current,sequence=cur.frames.filter(item=>item.kind===cur.frame?.kind);
    const index=sequence.findIndex(item=>item.id===id);
    const next=Array.from({length:sequence.length},(_,offset)=>sequence[(index+offset+1)%sequence.length]).find(item=>!failedFrames.current.has(item.id));
    if(cur.playing&&next){setFrameId(next.id);setNotice('Frame yang belum siap dilewati.');return;}
    setTileError('Sebagian gambar hujan belum termuat.');
    setPlaying(false);
  },[]);

  const mapReady=useCallback(()=>setMapProgress(100),[]);
  const mapLoadProgress=useCallback((value:number)=>setMapProgress(previous=>Math.max(previous,value)),[]);

  function chooseTab(value:Tab){setTab(value);setCollapsed(false);if(sheetPosition==='peek')setSheetPosition('half');}
  function minimizePanel(){
    if(desktop){
      setCollapsed(true);
      requestAnimationFrame(()=>document.getElementById(`tc-rail-${tab}`)?.focus());
    }else{
      setSheetPosition('peek');
    }
  }
  const chooseFrame=useCallback((id:string)=>{
    setPlaying(false);
    setTileError('');
    const latestId=playback.current.frames.findLast(item=>item.kind==='past')?.id;
    followLatest.current=!latestId||id===latestId;
    setFrameId(id);
  },[]);
  function togglePlayback(){
    if(playing){setPlaying(false);return;}
    failedFrames.current.clear();setTileError('');
    if(frame?.kind==='past'&&frames.length){
      const pastFrames=frames.filter(item=>item.kind==='past');
      if(pastFrames.length>1)setFrameId(pastFrames[0].id);
      else setFrameId(frames[0].id);
    }
    setPlaying(true);
  }

  function chooseAlert(alert:WeatherAlert){
    const camera=cameras.find(item=>item.position&&inJombang(item.position)&&alert.cameraIds.includes(item.id));
    const position=camera?.position||alert.polygons.flat().find(inJombang);
    if(position)selectPoint(position);
    if(desktop){
      setTab('alerts');
      setCollapsed(false);
    }else{
      setSheetPosition('peek');
    }
    setNotice('Zona peringatan BMKG (prediksi) ditandai garis jingga di peta.');
  }

  async function share(){
    const url=location.href;
    try{
      if(navigator.share){await navigator.share({title:'Cuaca Jombang · Pantau Jombang',url});return;}
      await navigator.clipboard.writeText(url);
      setNotice('Tautan lokasi cuaca disalin.');
    }catch(error){
      if(error instanceof DOMException&&error.name==='AbortError')return;
      setShareFallback(url);
      setInfoOpen(true);
    }
  }

  const compact=!desktop&&sheetPosition==='peek';
  const rainError=tileError||rain.error||(rain.data?.meta.status==='unavailable'?rain.data.meta.message||'Peta hujan belum tersedia.':'');
  const alertPillText=!ready||alerts.loading&&!alerts.data
    ?'Memeriksa BMKG…'
    :alertImpact.status==='inside'
      ?'Peringatan BMKG (Prediksi) di area ini'
      :activeAlerts.length
        ?`${activeAlerts.length} Peringatan BMKG (Prediksi)`
        :alerts.data?.meta.status==='available'
          ?'Aman · BMKG'
          :'Status BMKG belum pasti';
  const tabIndex=TABS.findIndex(item=>item.id===tab);

  const timelineProps={
    data:rain.data,
    coverage:rainCoverage,
    frame,
    displayedId,
    playing:playing&&visible,
    enabled:rainEnabled,
    error:rainError,
    speed:playbackSpeed,
    onSpeed:setPlaybackSpeed,
    onPlay:togglePlayback,
    onFrame:chooseFrame,
    onEnabled:()=>{setRainEnabled(value=>!value);setPlaying(false);},
    onRetry:()=>{failedFrames.current.clear();rain.retry();setRetryTiles(value=>value+1);setTileError('');},
  };
  const mapCredit=frame?.source==='rainviewer'
    ?'RADAR CUACA LIVE JAWA TIMUR · DOPPLER (RAINVIEWER)'
    :frame?.source==='librewxr'
      ?'RADAR CADANGAN OTOMATIS · LIBREWXR'
      :'PANTAUAN AKTUAL · SATELIT BMKG HIMAWARI-9';

  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion={reduced?'always':'never'}>
        <div
          className="wx-app tc-app explorer-desktop-upgrade"
          data-location-enabled={gps.enabled}
          data-sheet-peek={compact}
          data-sheet-position={sheetPosition}
          data-sidebar-collapsed={collapsed}
          data-keyboard={keyboard}
          onPointerDownCapture={()=>setKeyboard(false)}
          onKeyDownCapture={()=>setKeyboard(true)}
        >
          <div className="wx-entry-underlay" inert={entry.visible} aria-hidden={entry.visible||undefined}>
            <a
              className="skip-link"
              href="#tc-weather-panel"
              onClick={()=>{
                setCollapsed(false);
                setSheetPosition('expanded');
                requestAnimationFrame(()=>document.getElementById('tc-tab-forecast')?.focus());
              }}
            >
              Langsung ke informasi cuaca
            </a>

            <header className="wx-header">
              <Link href="/" className="wx-brand" aria-label="Pantau Jombang, beranda">
                <BrandLogo size="compact" noTagline/>
              </Link>
              <nav className="wx-header-nav" aria-label="Navigasi utama">
                <Link href="/pantau"><Map size={16}/>Peta</Link>
                <Link href="/pantau?view=list"><CameraIcon size={16}/>Kamera</Link>
                <Link href="/cuaca" aria-current="page"><CloudRain size={16}/>Cuaca</Link>
              </nav>

              <div className="wx-header-search">
                <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="wx-location-search" aria-label="Ganti lokasi cuaca">
                      <span className="wx-location-symbol" data-gps={gpsActiveLocked||undefined}>
                        {gpsActiveLocked?<LocateFixed size={19}/>:<MapPin size={19}/>}
                      </span>
                      <span>
                        <small>{gpsActiveLocked?'LOKASI AKURAT AKTIF':'LOKASI CUACA'}</small>
                        <strong>{displayLabel}</strong>
                      </span>
                      <Search size={18}/>
                    </button>
                  </DialogTrigger>
                  <LocationDialog>
                    <header className="wx-location-dialog-header">
                      <DialogTitle>Pilih lokasi cuaca</DialogTitle>
                      <DialogDescription>Cek langsung di posisimu sekarang, atau pilih kecamatan dan desa di Jombang.</DialogDescription>
                    </header>
                    <div className="wx-location-dialog-body">
                      <button
                        type="button"
                        className="tc-loc-gps-cta"
                        data-active={gpsActiveLocked}
                        onClick={handleLocationFromDialog}
                      >
                        <span className="tc-loc-gps-cta-icon" aria-hidden="true">
                          <LocateFixed size={22}/>
                        </span>
                        <span className="tc-loc-gps-cta-copy">
                          <strong>{gpsActiveLocked?'Perbarui Lokasiku (GPS Aktif)':'Cek Lokasiku Sekarang (Otomatis)'}</strong>
                          <small>Minta izin GPS akurat — tidak perlu ketik desa atau kecamatan</small>
                        </span>
                      </button>

                      <div className="wx-search-field">
                        <Search size={18}/>
                        <Input
                          type="search"
                          aria-label="Cari desa atau kecamatan"
                          placeholder="Cari nama desa atau kecamatan…"
                          maxLength={120}
                          value={query}
                          onChange={event=>setQuery(event.target.value)}
                        />
                      </div>

                      {query.trim()?(
                        <div className="wx-location-results">
                          {searchedVillages.map(item=>(
                            <button
                              type="button"
                              key={item.code}
                              onClick={()=>{gps.stop();setVillage(item.code);setDistrict(item.district);setPendingVillage(item.code);}}
                            >
                              <span className="wx-result-icon"><MapPin size={17}/></span>
                              <span>
                                <strong>{item.name}</strong>
                                <small>Kecamatan {districtByCode.get(item.district)?.name}</small>
                              </span>
                              {pendingVillage===item.code&&<Check size={16}/>}
                            </button>
                          ))}
                          {!searchedVillages.length&&<p className="weather-muted">Desa belum ditemukan. Coba ketik nama kecamatan atau sentuh peta langsung.</p>}
                        </div>
                      ):(
                        <div className="tc-popular-block">
                          <span className="tc-popular-heading">Area cepat di Jombang</span>
                          <div className="tc-popular-chips">
                            {POPULAR_JOMBANG_SPOTS.map(spot=>(
                              <button
                                key={spot.id}
                                type="button"
                                className="tc-popular-chip"
                                onClick={()=>{
                                  selectPoint(spot.position,spot.label);
                                  setLocationOpen(false);
                                  openForecast();
                                  setResetMap(value=>value+1);
                                }}
                              >
                                <MapPin size={14} aria-hidden="true"/>
                                <span>{spot.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <details className="wx-village-disclosure" open={false}>
                        <summary>Pilih dari daftar kecamatan &amp; desa lengkap</summary>
                        <LocationRegionSelector
                          district={district}
                          village={village}
                          onDistrict={value=>{setDistrict(value);setVillage('');setPendingVillage('');}}
                          onVillage={value=>{gps.stop();setVillage(value);setPendingVillage(value);}}
                        />
                      </details>
                      {pendingVillage&&<WeatherLoading compact label="Mencari lokasi desa"/>}
                    </div>
                    <footer className="wx-location-dialog-footer">
                      <MapPin size={16} aria-hidden="true"/>
                      <span>Kamu juga bisa sentuh titik mana saja di peta Jombang.</span>
                    </footer>
                  </LocationDialog>
                </Dialog>
              </div>

              <button
                type="button"
                className="wx-gps-toggle"
                role="switch"
                aria-checked={gps.enabled}
                data-busy={gps.state==='locating'||undefined}
                aria-label="Cek Lokasiku"
                title={gps.enabled?'Matikan Lokasiku':'Cek cuaca di lokasimu saat ini'}
                onClick={handleToggleLocation}
              >
                {gps.state==='locating'?<LoaderCircle size={18} aria-hidden="true"/>:<LocateFixed size={18} aria-hidden="true"/>}
                <span>{gpsActiveLocked?'Lokasiku Aktif':'Cek Lokasiku'}</span>
              </button>

              <Popover.Root>
                <Popover.Trigger asChild>
                  <button type="button" className="wx-more-button" aria-label="Menu tambahan cuaca">
                    <MoreHorizontal size={22}/>
                  </button>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Content className="wx-more-menu" align="end" sideOffset={8} aria-label="Menu tambahan cuaca">
                    <button type="button" onClick={()=>setPromptOpen(true)}>
                      <Sparkles size={18}/>Cek Lokasiku (Pop-up GPS)
                    </button>
                    <button type="button" role="switch" aria-checked={gps.enabled} onClick={handleToggleLocation}>
                      <Crosshair size={18}/>{gps.enabled?'Matikan Lokasiku':'Aktifkan Lokasiku'}
                    </button>
                    <button type="button" onClick={()=>void share()}>
                      <Share2 size={18}/>Bagikan lokasi cuaca
                    </button>
                    <div><span>Tema tampilan</span><ThemeToggle/></div>
                    <button type="button" onClick={()=>setInfoOpen(true)}>
                      <Info size={18}/>Sumber &amp; informasi data
                    </button>
                  </Popover.Content>
                </Popover.Portal>
              </Popover.Root>
            </header>

            <main className="wx-workspace" aria-label="Cuaca dan peta Jombang">
              <aside className="wx-sidebar" aria-label="Informasi cuaca lokasi">
                <nav className="wx-sidebar-rail" aria-label="Buka panel cuaca" hidden={!desktop||!collapsed}>
                  {TABS.map(({id,label,Icon})=>(
                    <button
                      type="button"
                      id={`tc-rail-${id}`}
                      key={id}
                      title={`Buka ${label}`}
                      aria-label={`Buka ${label}`}
                      aria-pressed={tab===id}
                      onClick={()=>{
                        chooseTab(id);
                        requestAnimationFrame(()=>document.getElementById(`tc-tab-${id}`)?.focus());
                      }}
                    >
                      <Icon size={21}/>
                      <span className="sr-only">{label}</span>
                    </button>
                  ))}
                </nav>

                <div className="wx-sidebar-panel" inert={desktop&&collapsed}>
                  <WeatherSheet
                    desktop={desktop}
                    position={sheetPosition}
                    onPositionChange={changeSheetPosition}
                    footer={<RainTimeControls {...timelineProps}/>}
                    title="Cuaca sekitar lokasi pilihan"
                    description="Pantauan hujan satelit BMKG Himawari-9, prakiraan cuaca BMKG, dan peringatan dini BMKG. Geser ke atas untuk detail lengkap."
                    header={
                      <>
                        <div id="tc-weather-panel" className="wx-sheet-summary tc-sheet-summary">
                          <h1 className="sr-only">Cuaca di {displayLabel}</h1>
                          <button
                            type="button"
                            className="wx-summary-location"
                            onClick={()=>{if(compact)setSheetPosition('half');}}
                            aria-label={`Cuaca di ${displayLabel}${compact?', ketuk untuk detail':''}`}
                          >
                            <span className="tc-summary-title-row">
                              <i className="tc-summary-dot" style={{background:humanSummary.rainColor}} aria-hidden="true"/>
                              <strong>{displayLabel}</strong>
                            </span>
                            <span className="tc-summary-sub">
                              {humanSummary.badgeText}
                              {compact&&' · Ketuk detail'}
                            </span>
                          </button>
                          <span className="wx-peek-temperature">
                            {current?.temperature===null||current?.temperature===undefined
                              ?<CloudRain size={26}/>
                              :<>{Math.round(current.temperature)}<sup>°</sup></>}
                          </span>
                          <button
                            type="button"
                            className="wx-summary-rain"
                            aria-label="Lapisan warna hujan"
                            title={rainEnabled?'Sembunyikan warna hujan':'Tampilkan warna hujan'}
                            aria-pressed={rainEnabled}
                            onClick={timelineProps.onEnabled}
                          >
                            <Droplets size={19}/>
                          </button>
                          <button
                            className="wx-expand-sheet"
                            type="button"
                            aria-label={desktop?'Minimize sidebar cuaca':compact?'Buka detail cuaca':'Ringkas panel cuaca'}
                            onClick={()=>compact?setSheetPosition('half'):minimizePanel()}
                          >
                            {desktop?<PanelLeftClose size={19}/>:<ChevronUp size={19}/>}
                          </button>
                        </div>

                        <div className="wx-tabs" data-base-ui-swipe-ignore inert={compact} role="tablist" aria-label="Menu informasi cuaca">
                          <m.span
                            className="wx-tab-indicator"
                            aria-hidden="true"
                            initial={false}
                            animate={{transform:`translateX(${tabIndex*100}%)`}}
                            transition={{duration:keyboard||reduced?0:.18,ease:[.23,1,.32,1]}}
                          />
                          {TABS.map(({id,label,Icon})=>(
                            <button
                              type="button"
                              role="tab"
                              id={`tc-tab-${id}`}
                              aria-controls={`tc-panel-${id}`}
                              aria-selected={tab===id}
                              tabIndex={tab===id?0:-1}
                              key={id}
                              onClick={()=>chooseTab(id)}
                              onKeyDown={event=>{
                                if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
                                event.preventDefault();
                                const count=TABS.length;
                                const index=event.key==='Home'?0:event.key==='End'?count-1:(tabIndex+(event.key==='ArrowRight'?1:count-1))%count;
                                chooseTab(TABS[index].id);
                                document.getElementById(`tc-tab-${TABS[index].id}`)?.focus();
                              }}
                            >
                              <Icon size={15}/>
                              {label}
                              {id==='alerts'&&activeAlerts.length>0&&<i>{activeAlerts.length}</i>}
                            </button>
                          ))}
                        </div>

                        <div className="wx-camera-shortcut tc-camera-shortcut">
                          <Link
                            href={cameraMapHref}
                            title={nearbyCamera?`Buka ${nearbyCamera.camera.name} di peta CCTV`:'Buka peta CCTV Jombang'}
                          >
                            <span className="tc-cam-icon"><CameraIcon size={16} aria-hidden="true"/></span>
                            <span className="tc-cam-copy">
                              <strong>{nearbyCamera?`Cek CCTV Terdekat · ${formatDistanceKm(nearbyCamera.distanceKm)}`:'Lihat CCTV Jombang'}</strong>
                              <small>{nearbyCamera?nearbyCamera.camera.name:'Pantau langsung kondisi jalanan sekitar'}</small>
                            </span>
                            <ExternalLink size={14} aria-hidden="true"/>
                          </Link>
                        </div>
                      </>
                    }
                  >
                    <div className="wx-sheet-scroll">
                      <section role="tabpanel" id="tc-panel-forecast" aria-labelledby="tc-tab-forecast" hidden={tab!=='forecast'}>
                        <PointForecast
                          data={forecast.data}
                          loading={forecast.loading}
                          error={forecast.error}
                          onRetry={forecast.retry}
                          selectedTime={selectedTime}
                          onTime={setSelectedTime}
                          alertImpact={alertImpact}
                          onOpenAlerts={()=>chooseTab('alerts')}
                        />
                      </section>

                      <section role="tabpanel" id="tc-panel-rain" aria-labelledby="tc-tab-rain" hidden={tab!=='rain'}>
                        <RainTimeline {...timelineProps}/>
                      </section>

                      <section role="tabpanel" id="tc-panel-alerts" aria-labelledby="tc-tab-alerts" hidden={tab!=='alerts'}>
                        <AlertPanel
                          data={alerts.data}
                          loading={!ready||alerts.loading}
                          error={alerts.error}
                          onRetry={alerts.retry}
                          onChoose={chooseAlert}
                          alertImpact={alertImpact}
                          locationLabel={displayLabel}
                        />
                      </section>

                      <div className="wx-panel-footer">
                        <span><i/>Jombang, lebih dekat.</span>
                        <button type="button" onClick={()=>setInfoOpen(true)}>Tentang data<Info size={12}/></button>
                      </div>
                    </div>
                  </WeatherSheet>
                </div>
              </aside>

              <div className="wx-map-stage">
                <WxMap
                  point={point}
                  deviceLocation={gps.enabled&&gps.fix?{...gps.fix,fresh:gps.fresh}:null}
                  alerts={alerts.data?.alerts||EMPTY_ALERTS}
                  frames={frames}
                  frame={frame}
                  rainEnabled={rainEnabled&&!!rain.data?.enabled}
                  preload={playing&&visible}
                  opacity={opacity}
                  desktop={desktop}
                  reset={resetMap}
                  retry={retryTiles}
                  onPoint={pos=>selectPoint(pos)}
                  onFrameStatus={frameStatus}
                  onRainCoverage={updateRainCoverage}
                  onReady={mapReady}
                  onLoadProgress={mapLoadProgress}
                />

                <button
                  type="button"
                  className="wx-alert-pill tc-alert-pill"
                  data-impact={activeAlerts.length?alertImpact.status:'clear'}
                  data-warning={activeAlerts.length>0}
                  aria-label={alertPillText}
                  title={alertPillText}
                  onClick={()=>chooseTab('alerts')}
                >
                  {alertImpact.status==='inside'
                    ?<ShieldAlert size={16}/>
                    :activeAlerts.length
                      ?<TriangleAlert size={16}/>
                      :<ShieldCheck size={16}/>}
                  <span className="tc-alert-pill-text">{alertPillText}</span>
                </button>

                <CurrentLocationStatus
                  location={gps}
                  inRegion={gpsInRegion}
                  areaLabel={placeInfo.areaLabel}
                  onCenter={()=>setResetMap(value=>value+1)}
                  onStop={gps.stop}
                  onManual={()=>{gps.stop();setLocationOpen(true);}}
                />

                {showPickHint&&(
                  <p className="wx-map-pick-hint">
                    <MapPin size={13}/>Sentuh peta untuk cek cuaca di titik lain
                  </p>
                )}

                <div className="wx-map-tools">
                  <div className="wx-map-zoom"/>
                  {desktop&&(
                    <button
                      type="button"
                      className="tc-tool-gps"
                      data-active={gpsActiveLocked||undefined}
                      aria-label="Pusatkan ke lokasiku saat ini"
                      title="Cek lokasiku saat ini"
                      onClick={handleRequestLocationUx}
                    >
                      {gps.state==='locating'?<LoaderCircle size={18} className="tc-spin"/>:<LocateFixed size={19}/>}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Kembali ke titik pilihan"
                    title="Kembali ke titik pilihan"
                    onClick={()=>setResetMap(value=>value+1)}
                  >
                    <Compass size={19}/>
                  </button>
                  <Popover.Root open={settings} onOpenChange={setSettings}>
                    <Popover.Trigger asChild>
                      <button type="button" aria-label="Pengaturan warna hujan" title="Atur lapisan hujan">
                        <SlidersHorizontal size={19}/>
                      </button>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content className="wx-layer-settings" side="left" align="start" sideOffset={10} aria-label="Pengaturan warna hujan">
                        <strong>Lapisan warna hujan</strong>
                        <label>
                          Kejelasan warna ({Math.round(opacity*100)}%)
                          <input type="range" min={.3} max={1} step={.05} value={opacity} onChange={event=>setOpacity(Number(event.target.value))}/>
                        </label>
                        <p>Hijau = gerimis/ringan, kuning = mulai deras, oranye = deras, merah = sangat lebat/badai (Satelit BMKG Himawari-9).</p>
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </div>

                {/* Floating 4-color rain legend directly on the map */}
                <MapRainLegend
                  enabled={rainEnabled}
                  opacity={opacity}
                  onOpacity={setOpacity}
                  onToggleRain={timelineProps.onEnabled}
                />

                {/* Mobile Thumb-Zone GPS FAB */}
                <button
                  type="button"
                  className="tc-gps-fab"
                  data-active={gpsActiveLocked||undefined}
                  data-busy={gps.state==='locating'||undefined}
                  aria-label={gpsActiveLocked?'Pusatkan ke lokasiku':'Cek lokasiku sekarang'}
                  onClick={handleRequestLocationUx}
                >
                  {gps.state==='locating'?<LoaderCircle size={19}/>:<LocateFixed size={19}/>}
                  <span>{gpsActiveLocked?'Lokasiku':'Cek Lokasiku'}</span>
                </button>

                {desktop&&<div className="wx-rain-player"><RainTimeControls {...timelineProps}/></div>}

                <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
                  <DialogContent className="wx-info-dialog" closeLabel="Tutup informasi data">
                    <DialogTitle>Langit, peta, dan sumbernya.</DialogTitle>
                    <DialogDescription>Data resmi BMKG untuk Kabupaten Jombang — memisahkan pantauan satelit aktual dari prakiraan/prediksi.</DialogDescription>
                    <div className="wx-source-list">
                      <article>
                        <CloudRain size={21}/>
                        <div>
                          <h3>Peta hujan aktual — Satelit BMKG Himawari-9</h3>
                          <p>Citra pantauan awan hujan Satelit BMKG Himawari-9 Jawa Timur yang diperbarui tiap 10 menit. Ini adalah patokan utama untuk melihat hujan yang sedang turun saat ini.</p>
                          <a href="https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Jatim.png" target="_blank" rel="noopener noreferrer">BMKG Inderaja Himawari-9<ExternalLink size={12}/></a>
                          <span> · </span>
                          <a href="https://stamet-juanda.bmkg.go.id/radar/" target="_blank" rel="noopener noreferrer">Radar WOFI BMKG Juanda<ExternalLink size={12}/></a>
                        </div>
                      </article>
                      <article>
                        <Compass size={21}/>
                        <div>
                          <h3>Prakiraan cuaca BMKG (per 3 jam · hanya prediksi)</h3>
                          <p>Diambil langsung dari API resmi Prakiraan Cuaca BMKG tingkat desa/kecamatan. Bersifat prediksi sehingga besar kemungkinan bisa berbeda dari kondisi nyata di lapangan.</p>
                          <a href="https://data.bmkg.go.id/prakiraan-cuaca/" target="_blank" rel="noopener noreferrer">BMKG Prakiraan Cuaca<ExternalLink size={12}/></a>
                        </div>
                      </article>
                      <article>
                        <TriangleAlert size={21}/>
                        <div>
                          <h3>Peringatan dini BMKG (potensi · hanya prediksi)</h3>
                          <p>Peringatan dini cuaca berasal langsung dari feed resmi Nowcast CAP BMKG. Bersifat kewaspadaan potensi dan tidak selalu terjadi di setiap titik.</p>
                          <a href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber: BMKG<ExternalLink size={12}/></a>
                        </div>
                      </article>
                    </div>
                    <p className="wx-model-note">Tampilan utama bersumber 100% dari data resmi BMKG dengan cache pintar &amp; cadangan otomatis bila server BMKG sedang gangguan atau kunjungan tinggi. Untuk kondisi paling nyata, padukan warna satelit Himawari-9 dengan CCTV terdekat.</p>
                    {shareFallback&&<label className="wx-share-fallback">Salin tautan lokasi<Input readOnly value={shareFallback} onFocus={event=>event.target.select()}/></label>}
                  </DialogContent>
                </Dialog>

                {notice&&<div className="wx-notice" role="status" aria-live="polite"><Check size={15}/>{notice}</div>}
                <span className="wx-map-credit">{mapCredit}</span>
              </div>
            </main>
          </div>

          <QuickLocationPrompt
            open={promptOpen&&!entry.visible}
            location={gps}
            inRegion={gpsInRegion}
            resolvedArea={placeInfo.areaLabel}
            onActivateLocation={handleActivateLocation}
            onChooseManual={()=>{dismissPrompt();setLocationOpen(true);}}
            onDismiss={dismissPrompt}
          />

          {entry.visible&&<WeatherEntryLoading status={entry.status} leaving={entry.leaving} onSkip={entry.dismiss}/>}
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
