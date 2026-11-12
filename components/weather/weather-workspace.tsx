'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useCallback,useEffect,useMemo,useRef,useState,useSyncExternalStore} from 'react';
import {LazyMotion,m,MotionConfig} from 'motion/react';
import {Popover} from 'radix-ui';
import {Camera as CameraIcon,Check,ChevronUp,CloudRain,Compass,Crosshair,Droplets,ExternalLink,Info,Map,MapPin,MoreHorizontal,PanelLeftClose,Search,Share2,SlidersHorizontal,TriangleAlert} from 'lucide-react';
import type {Camera,Position} from '@/lib/catalog';
import type {AlertData,ForecastData,RadarData,RainMapCoverage,WeatherAlert} from '@/lib/weather/types';
import {DEFAULT_DISTRICT,districtByCode,inJombang,JOMBANG_CENTER,nearestCameras,villageByCode,villages} from '@/lib/weather/regions';
import {BrandLogo} from '@/components/brand-logo';
import {ThemeToggle} from '@/components/theme-toggle';
import {useExplorerMobileNav,type MobileTab} from '@/components/mobile-nav';
import {Dialog,DialogContent,DialogDescription,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {Input} from '@/components/ui/input';
import {AlertPanel} from './weather-panels';
import {LocationRegionSelector} from './location-region-selector';
import {PointForecast} from './point-forecast';
import {RainTimeline,RainTimeControls} from './rain-timeline';
import {RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';
import {WeatherLoading} from './weather-loading';
import {WeatherEntryLoading,useWeatherEntry} from './weather-entry';
import {WeatherSheet,type WeatherSheetPosition} from './weather-sheet';
import {useWeather} from './use-weather';
import {useCurrentLocation} from './use-current-location';
import {CurrentLocationStatus} from './current-location';
import './current-location.css';

const loadFeatures=()=>import('@/components/explorer-motion-features').then(module=>module.default);
const WxMap=dynamic(()=>import('./wx-map'),{ssr:false,loading:()=>null});
const EMPTY_ALERTS:WeatherAlert[]=[],EMPTY_FRAMES:RadarData['frames']=[];
const TABS=[{id:'forecast',label:'Cuaca',Icon:CloudRain},{id:'rain',label:'Hujan',Icon:Droplets},{id:'alerts',label:'Peringatan',Icon:TriangleAlert}] as const;
type Tab=typeof TABS[number]['id'];
const reducedQuery='(prefers-reduced-motion: reduce)';
const readReduced=()=>window.matchMedia(reducedQuery).matches;
const serverReduced=()=>true;
function subscribeReduced(notify:()=>void){const query=window.matchMedia(reducedQuery);query.addEventListener('change',notify);return()=>query.removeEventListener('change',notify);}

export function WeatherWorkspace({cameras}:{cameras:Camera[]}){
  const reduced=useSyncExternalStore(subscribeReduced,readReduced,serverReduced);
  const [ready,setReady]=useState(false),[desktop,setDesktop]=useState(false),[keyboard,setKeyboard]=useState(false),[visible,setVisible]=useState(true);
  const [mapProgress,setMapProgress]=useState(0);
  const [point,setPoint]=useState<Position>(JOMBANG_CENTER),[label,setLabel]=useState('Pusat Jombang'),[selectedId,setSelectedId]=useState<number|null>(null);
  const [tab,setTab]=useState<Tab>('forecast'),[sheetPosition,setSheetPosition]=useState<WeatherSheetPosition>('peek'),[collapsed,setCollapsed]=useState(false);
  const [locationOpen,setLocationOpen]=useState(false),[infoOpen,setInfoOpen]=useState(false),[query,setQuery]=useState('');
  const [district,setDistrict]=useState(DEFAULT_DISTRICT),[village,setVillage]=useState(''),[pendingVillage,setPendingVillage]=useState('');
  const [rainEnabled,setRainEnabled]=useState(true),[playing,setPlaying]=useState(false),[frameId,setFrameId]=useState(''),[displayedId,setDisplayedId]=useState(''),[tileError,setTileError]=useState('');
  const [playbackSpeed,setPlaybackSpeed]=useState(1);
  const [opacity,setOpacity]=useState(.72),[settings,setSettings]=useState(false),[retryTiles,setRetryTiles]=useState(0),[resetMap,setResetMap]=useState(0);
  const gps=useCurrentLocation(visible);
  const [approximateLocation,setApproximateLocation]=useState(false);
  const gpsInRegion=!!gps.fix&&inJombang(gps.fix);
  const [notice,setNotice]=useState(''),[shareFallback,setShareFallback]=useState(''),[selectedTime,setSelectedTime]=useState<string|null>(null);
  const [rainCoverage,setRainCoverage]=useState<RainMapCoverage>({frameId:'',state:'loading'});
  const searchDialog=useRef<HTMLDivElement>(null);
  const autoplayInitialized=useRef(false),restoredFrame=useRef('');
  const forecast=useWeather<ForecastData>(ready?`/api/weather/forecast?lat=${point.lat.toFixed(3)}&lng=${point.lng.toFixed(3)}`:null,900000,ready);
  const alerts=useWeather<AlertData>('/api/weather/alerts',60000,ready);
  const rain=useWeather<RadarData>('/api/weather/radar',60000,ready&&rainEnabled);
  const villageForecast=useWeather<ForecastData>(pendingVillage?`/api/weather/forecast?adm4=${pendingVillage}`:null,1800000,ready&&!!pendingVillage);
  const entry=useWeatherEntry({hydrated:ready,mapProgress,forecastSettled:ready&&!forecast.loading&&!!(forecast.data||forecast.error),alertsSettled:ready&&!alerts.loading&&!!(alerts.data||alerts.error),rainSettled:!rainEnabled||ready&&!rain.loading&&!!(rain.data||rain.error)});
  const frames=rain.data?.frames||EMPTY_FRAMES;
  const frame=frames.find(item=>item.id===frameId)||frames.findLast(item=>item.kind==='past')||null;
  const failedFrames=useRef(new Set<string>());
  const playback=useRef({playing,frames,frame});playback.current={playing,frames,frame};
  const nearbyCamera=useMemo(()=>nearestCameras(cameras,point)[0]?.camera??null,[cameras,point]);
  const cameraMapHref=nearbyCamera?`/pantau?camera=${nearbyCamera.id}`:'/pantau';
  const now=Date.now();
  const activeAlerts=(alerts.data?.alerts||EMPTY_ALERTS).filter(alert=>Date.parse(alert.startsAt)<=now&&Date.parse(alert.expiresAt)>now);
  const current=forecast.data?.current;
  const searchedVillages=useMemo(()=>{const term=query.trim().toLocaleLowerCase('id');return term?villages.filter(item=>`${item.name} ${districtByCode.get(item.district)?.name||''}`.toLocaleLowerCase('id').includes(term)).slice(0,12):[];},[query]);
  const changeSheetPosition=useCallback((next:WeatherSheetPosition)=>{
    setSheetPosition(next);
    if(next==='peek'&&document.activeElement?.closest('.wx-sheet-content,.wx-tabs'))requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.wx-expand-sheet')?.focus({preventScroll:true}));
  },[]);
  const openForecast=useCallback(()=>{setTab('forecast');setCollapsed(false);setSheetPosition('half');},[]);
  const changeMobileTab=useCallback((value:MobileTab)=>{if(value==='weather')openForecast();},[openForecast]);
  useExplorerMobileNav({active:'weather',onChange:changeMobileTab,hidden:false});

  useEffect(()=>{
    const media=window.matchMedia('(min-width:900px)');const resize=()=>setDesktop(media.matches);resize();media.addEventListener('change',resize);
    const read=()=>{
      gps.stop();setApproximateLocation(false);
      const params=new URLSearchParams(location.search),id=Number(params.get('camera')),camera=cameras.find(item=>item.id===id);
      const lat=params.get('lat'),lng=params.get('lng'),candidate={lat:Number(lat),lng:Number(lng)};
      const code=params.get('adm4')||'',entry=villageByCode.get(code);
      const chosen=lat!==null&&lng!==null&&lat.trim()&&lng.trim()&&inJombang(candidate)?candidate:camera?.position&&inJombang(camera.position)?camera.position:JOMBANG_CENTER;
      setPoint(chosen);setLabel(camera?.position&&Math.abs(camera.position.lat-chosen.lat)<.001&&Math.abs(camera.position.lng-chosen.lng)<.001?camera.name:entry?entry.name:chosen===JOMBANG_CENTER?'Pusat Jombang':'Titik pilihan di Jombang');
      setSelectedId(camera?.id||null);setVillage(entry?code:'');setDistrict(entry?.district||DEFAULT_DISTRICT);if(entry&&lat===null&&!camera?.position)setPendingVillage(code);
      setRainEnabled(params.get('radar')!=='0');restoredFrame.current=params.get('frame')||'';autoplayInitialized.current=params.get('play')==='0';setPlaying(false);
    };
    read();
    const visibility=()=>setVisible(!document.hidden);visibility();document.addEventListener('visibilitychange',visibility);
    setReady(true);window.addEventListener('popstate',read);
    return()=>{media.removeEventListener('change',resize);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('popstate',read);};
  },[cameras,gps.stop]);
  useEffect(()=>{
    if(!locationOpen||!window.visualViewport)return;
    const viewport=window.visualViewport;
    const update=()=>{searchDialog.current?.style.setProperty('--wx-visual-height',`${viewport.height}px`);searchDialog.current?.style.setProperty('--wx-visual-top',`${viewport.offsetTop}px`);};
    const raf=requestAnimationFrame(update);viewport.addEventListener('resize',update);viewport.addEventListener('scroll',update);
    return()=>{cancelAnimationFrame(raf);viewport.removeEventListener('resize',update);viewport.removeEventListener('scroll',update);};
  },[locationOpen]);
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
    const timer=setTimeout(()=>{const index=sequence.findIndex(item=>item.id===frame.id);setFrameId(sequence[(index+1)%sequence.length].id);},1200/playbackSpeed);
    return()=>clearTimeout(timer);
  },[playing,visible,rainEnabled,rain.data?.enabled,frame,displayedId,rainCoverage,tileError,frames,playbackSpeed]);
  useEffect(()=>{
    if(!pendingVillage)return;const result=villageForecast.data;
    if(result?.location&&inJombang(result.location.position)){setPoint(result.location.position);setLabel(result.location.village);setSelectedId(null);setPendingVillage('');setLocationOpen(false);openForecast();setNotice('Prakiraan model ditampilkan untuk sekitar desa pilihan.');}
    else if(villageForecast.error||result?.meta.status==='unavailable'){setNotice('Lokasi desa belum dapat dimuat. Pilih titik di peta atau coba desa lain.');setPendingVillage('');}
  },[pendingVillage,villageForecast.data,villageForecast.error,openForecast]);
  useEffect(()=>{setSelectedTime(null);},[point]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),5000);return()=>clearTimeout(timer);},[notice]);

  useEffect(()=>{
    const fix=gps.fix;
    if(!gps.enabled||!gps.fresh||!fix||!gpsInRegion||!gps.precise&&!approximateLocation)return;
    setPoint(previous=>Math.abs(previous.lat-fix.lat)<.00001&&Math.abs(previous.lng-fix.lng)<.00001?previous:{lat:fix.lat,lng:fix.lng});
    setLabel(gps.precise?'Lokasiku':'Lokasiku (perkiraan)');setSelectedId(null);setVillage('');setPendingVillage('');
  },[gps.enabled,gps.fix,gps.fresh,gps.precise,gpsInRegion,approximateLocation]);
  useEffect(()=>{if(!gps.enabled||!gps.fresh||!gpsInRegion||!gps.precise&&!approximateLocation)setLabel(previous=>previous.startsWith('Lokasiku')?'Titik lokasi terakhir':previous);},[gps.enabled,gps.fresh,gps.precise,gpsInRegion,approximateLocation]);
  function toggleCurrentLocation(){setApproximateLocation(false);gps.toggle();}
  function stopCurrentLocation(){setApproximateLocation(false);gps.stop();}

  const selectPoint=useCallback((position:Position)=>{gps.stop();setApproximateLocation(false);setPoint(position);setLabel('Titik pilihan di Jombang');setSelectedId(null);setVillage('');setPendingVillage('');setTab('forecast');},[gps.stop]);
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
  function chooseTab(value:Tab){setTab(value);setCollapsed(false);if(sheetPosition==='peek')setSheetPosition('half');}
  function minimizePanel(){if(desktop){setCollapsed(true);requestAnimationFrame(()=>document.getElementById(`wx-rail-${tab}`)?.focus());}else setSheetPosition('peek');}
  const chooseFrame=useCallback((id:string)=>{setPlaying(false);setTileError('');setFrameId(id);},[]);
  function togglePlayback(){if(playing){setPlaying(false);return;}failedFrames.current.clear();setTileError('');if(frame?.kind==='past'&&frames.length)setFrameId(frames.find(item=>item.kind==='past')!.id);setPlaying(true);}
  function chooseAlert(alert:WeatherAlert){const camera=cameras.find(item=>item.position&&inJombang(item.position)&&alert.cameraIds.includes(item.id));const position=camera?.position||alert.polygons.flat().find(inJombang);if(position)selectPoint(position);setTab('alerts');setCollapsed(false);setSheetPosition('half');setNotice('Wilayah peringatan ditampilkan dengan garis jingga.');}
  async function share(){const url=location.href;try{if(navigator.share){await navigator.share({title:'Cuaca Jombang · Pantau Jombang',url});return;}await navigator.clipboard.writeText(url);setNotice('Tautan lokasi cuaca disalin.');}catch(error){if(error instanceof DOMException&&error.name==='AbortError')return;setShareFallback(url);setInfoOpen(true);}}
  const compact=!desktop&&sheetPosition==='peek';
  const rainError=tileError||rain.error||(rain.data?.meta.status==='unavailable'?rain.data.meta.message||'Estimasi hujan belum tersedia.':'');
  const alertLabel=!ready||alerts.loading&&!alerts.data?'Memeriksa peringatan':activeAlerts.length?`${activeAlerts.length} peringatan aktif`:alerts.data?.meta.status==='available'?'Peringatan BMKG':'Status peringatan belum pasti';
  const tabIndex=TABS.findIndex(item=>item.id===tab);
  const timelineProps={data:rain.data,coverage:rainCoverage,frame,displayedId,playing:playing&&visible,enabled:rainEnabled,error:rainError,speed:playbackSpeed,onSpeed:setPlaybackSpeed,onPlay:togglePlayback,onFrame:chooseFrame,onEnabled:()=>{setRainEnabled(value=>!value);setPlaying(false);},onRetry:()=>{failedFrames.current.clear();rain.retry();setRetryTiles(value=>value+1);setTileError('');}};

  return <LazyMotion features={loadFeatures} strict><MotionConfig reducedMotion={reduced?'always':'never'}><div className="wx-app explorer-desktop-upgrade" data-location-enabled={gps.enabled} data-sheet-peek={compact} data-sheet-position={sheetPosition} data-sidebar-collapsed={collapsed} data-keyboard={keyboard} onPointerDownCapture={()=>setKeyboard(false)} onKeyDownCapture={()=>setKeyboard(true)}>
    <div className="wx-entry-underlay" inert={entry.visible} aria-hidden={entry.visible||undefined}>
    <a className="skip-link" href="#wx-weather-panel" onClick={()=>{setCollapsed(false);setSheetPosition('expanded');requestAnimationFrame(()=>document.getElementById('wx-tab-forecast')?.focus());}}>Langsung ke informasi cuaca</a>
    <header className="wx-header"><Link href="/" className="wx-brand" aria-label="Pantau Jombang, beranda"><BrandLogo size="compact" noTagline/></Link><nav className="wx-header-nav" aria-label="Navigasi utama"><Link href="/pantau" prefetch={false}><Map size={16}/>Peta</Link><Link href="/pantau?view=list" prefetch={false}><CameraIcon size={16}/>Kamera</Link><Link href="/cuaca" aria-current="page"><CloudRain size={16}/>Cuaca</Link></nav><div className="wx-header-search">      <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
        <DialogTrigger asChild><button type="button" className="wx-location-search" aria-label="Cari lokasi cuaca"><span className="wx-location-symbol"><MapPin size={20}/></span><span><small>CUACA DI SEKITAR</small><strong>{label}</strong></span><Search size={18}/></button></DialogTrigger>
        <DialogContent ref={searchDialog} className="wx-location-dialog" closeLabel="Tutup pencarian lokasi">
          <header className="wx-location-dialog-header"><DialogTitle>Pilih lokasi cuaca</DialogTitle><DialogDescription>Cari lokasi atau pilih kecamatan dan desa.</DialogDescription></header><div className="wx-location-dialog-body">
          <div className="wx-search-field"><Search size={18}/><Input type="search" aria-label="Cari desa atau kecamatan" placeholder="Cari desa atau kecamatan…" maxLength={120} value={query} onChange={event=>setQuery(event.target.value)}/></div>
          <button type="button" className="wx-center-location" onClick={()=>{selectPoint(JOMBANG_CENTER);setLabel('Pusat Jombang');setLocationOpen(false);openForecast();setResetMap(value=>value+1);}}><Compass size={18}/><span>Pusat Jombang<small>Kembali ke pusat kota</small></span></button>
          {query.trim()?<div className="wx-location-results">{searchedVillages.map(item=><button type="button" key={item.code} onClick={()=>{gps.stop();setApproximateLocation(false);setVillage(item.code);setDistrict(item.district);setPendingVillage(item.code);}}><span className="wx-result-icon"><MapPin size={17}/></span><span><strong>{item.name}</strong><small>Kecamatan {districtByCode.get(item.district)?.name}</small></span>{pendingVillage===item.code&&<Check size={16}/>}</button>)}{!searchedVillages.length&&<p className="weather-muted">Desa belum ditemukan. Coba nama kecamatan atau pilih langsung di peta.</p>}</div>:null}
          <details className="wx-village-disclosure" open={!query.trim()}><summary>Pilih kecamatan dan desa</summary><LocationRegionSelector district={district} village={village} onDistrict={value=>{setDistrict(value);setVillage('');setPendingVillage('');}} onVillage={value=>{gps.stop();setApproximateLocation(false);setVillage(value);setPendingVillage(value);}}/></details>
          {pendingVillage&&<WeatherLoading compact label="Mencari lokasi desa"/>}</div><footer className="wx-location-dialog-footer"><MapPin size={16} aria-hidden="true"/><span>Kamu juga bisa memilih titik di peta.</span></footer>
        </DialogContent>
      </Dialog>
</div><button type="button" className="wx-gps-toggle" role="switch" aria-checked={gps.enabled} aria-label="Lokasiku" title={gps.enabled?'Matikan lokasi saat ini':'Gunakan lokasiku saat ini'} onClick={toggleCurrentLocation}><Crosshair size={20} aria-hidden="true"/><span>Lokasiku</span></button><Popover.Root><Popover.Trigger asChild><button type="button" className="wx-more-button" aria-label="Menu tambahan cuaca"><MoreHorizontal size={22}/></button></Popover.Trigger><Popover.Portal><Popover.Content className="wx-more-menu" align="end" sideOffset={8} aria-label="Menu tambahan cuaca"><button type="button" role="switch" aria-checked={gps.enabled} onClick={toggleCurrentLocation}><Crosshair size={18}/>{gps.enabled?'Matikan Lokasiku':'Aktifkan Lokasiku'}</button><button type="button" onClick={()=>void share()}><Share2 size={18}/>Bagikan lokasi</button><div><span>Tema tampilan</span><ThemeToggle/></div><button type="button" onClick={()=>setInfoOpen(true)}><Info size={18}/>Informasi sumber</button></Popover.Content></Popover.Portal></Popover.Root></header>
    <main className="wx-workspace" aria-label="Cuaca dan peta Jombang">
      <aside className="wx-sidebar" aria-label="Informasi lokasi"><nav className="wx-sidebar-rail" aria-label="Buka panel cuaca" hidden={!desktop||!collapsed}>{TABS.map(({id,label,Icon})=><button type="button" id={`wx-rail-${id}`} key={id} title={`Buka ${label}`} aria-label={`Buka ${label}`} aria-pressed={tab===id} onClick={()=>{chooseTab(id);requestAnimationFrame(()=>document.getElementById(`wx-tab-${id}`)?.focus());}}><Icon size={21}/><span className="sr-only">{label}</span></button>)}</nav><div className="wx-sidebar-panel" inert={desktop&&collapsed}>      <WeatherSheet desktop={desktop} position={sheetPosition} onPositionChange={changeSheetPosition} footer={<RainTimeControls {...timelineProps}/>} title="Cuaca sekitar lokasi pilihan" description="Cuaca, hujan, dan peringatan. Tarik pegangan untuk mengubah ukuran panel; tombol ringkas tetap menampilkan kontrol waktu." header={<>
        <div id="wx-weather-panel" className="wx-sheet-summary"><h1 className="sr-only">Cuaca di {label}</h1><button type="button" className="wx-summary-location" onClick={()=>{if(compact)setSheetPosition('half');}} aria-label={`Cuaca di ${label}${compact?', perluas informasi':''}`}><strong>{label==='Titik pilihan di Jombang'?`${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`:label}</strong><span className="wx-mini-legend"><i style={{background:RAIN_PALETTE_GRADIENT}}/>Ringan–lebat</span></button><span className="wx-peek-temperature">{current?.temperature===null||current?.temperature===undefined?<CloudRain size={26}/>:<>{Math.round(current.temperature)}<sup>°</sup></>}</span><button type="button" className="wx-summary-rain" aria-label="Estimasi hujan" title={rainEnabled?'Matikan lapisan estimasi hujan':'Aktifkan lapisan estimasi hujan'} aria-pressed={rainEnabled} onClick={timelineProps.onEnabled}><Droplets size={19}/></button><button className="wx-expand-sheet" type="button" aria-label={desktop?'Minimize sidebar cuaca':compact?'Perluas informasi cuaca':'Ringkas informasi cuaca'} onClick={()=>compact?setSheetPosition('half'):minimizePanel()}>{desktop?<PanelLeftClose size={19}/>:<ChevronUp size={19}/>}</button></div>
        <div className="wx-tabs" data-base-ui-swipe-ignore inert={compact} role="tablist" aria-label="Informasi sekitar lokasi"><m.span className="wx-tab-indicator" aria-hidden="true" initial={false} animate={{transform:`translateX(${tabIndex*100}%)`}} transition={{duration:keyboard||reduced?0:.18,ease:[.23,1,.32,1]}}/>{TABS.map(({id,label,Icon})=><button type="button" role="tab" id={`wx-tab-${id}`} aria-controls={`wx-panel-${id}`} aria-selected={tab===id} tabIndex={tab===id?0:-1} key={id} onClick={()=>chooseTab(id)} onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const count=TABS.length,index=event.key==='Home'?0:event.key==='End'?count-1:(tabIndex+(event.key==='ArrowRight'?1:count-1))%count;chooseTab(TABS[index].id);document.getElementById(`wx-tab-${TABS[index].id}`)?.focus();}}><Icon size={15}/>{label}{id==='alerts'&&activeAlerts.length>0&&<i>{activeAlerts.length}</i>}</button>)}</div>
        <div className="wx-camera-shortcut"><Link href={cameraMapHref} prefetch={false} title={nearbyCamera?`Buka ${nearbyCamera.name} di peta CCTV utama`:'Buka peta CCTV Jombang'}><CameraIcon size={16} aria-hidden="true"/><span>Lihat CCTV sekitar</span><ExternalLink size={14} aria-hidden="true"/></Link></div>
        </>}>
        <div className="wx-sheet-scroll"><section role="tabpanel" id="wx-panel-rain" aria-labelledby="wx-tab-rain" hidden={tab!=='rain'}><RainTimeline {...timelineProps}/></section><section role="tabpanel" id="wx-panel-forecast" aria-labelledby="wx-tab-forecast" hidden={tab!=='forecast'}><PointForecast data={forecast.data} loading={forecast.loading} error={forecast.error} onRetry={forecast.retry} selectedTime={selectedTime} onTime={setSelectedTime}/></section>
          <section role="tabpanel" id="wx-panel-alerts" aria-labelledby="wx-tab-alerts" hidden={tab!=='alerts'}><AlertPanel data={alerts.data} loading={!ready||alerts.loading} error={alerts.error} onRetry={alerts.retry} onChoose={chooseAlert}/></section>
          <div className="wx-panel-footer"><span><i/>Jombang, lebih dekat.</span><button type="button" onClick={()=>setInfoOpen(true)}>Tentang data<Info size={12}/></button></div>
        </div>
      </WeatherSheet>
</div></aside>
      <div className="wx-map-stage">
      <WxMap point={point} deviceLocation={gps.enabled&&gps.fix?{...gps.fix,fresh:gps.fresh}:null} alerts={alerts.data?.alerts||EMPTY_ALERTS} frames={frames} frame={frame} rainEnabled={rainEnabled&&!!rain.data?.enabled} preload={playing&&visible} opacity={opacity} desktop={desktop} reset={resetMap} retry={retryTiles} onPoint={selectPoint} onFrameStatus={frameStatus} onRainCoverage={updateRainCoverage} onReady={mapReady} onLoadProgress={mapLoadProgress}/>
      <CurrentLocationStatus location={gps} inRegion={gpsInRegion} approximate={approximateLocation} onApproximate={()=>setApproximateLocation(true)} onStop={stopCurrentLocation}/>
      <p className="wx-map-pick-hint"><MapPin size={13}/>Sentuh peta untuk cek cuaca di titik lain</p>
      <div className="wx-map-tools"><div className="wx-map-zoom"/><button type="button" aria-label="Kembali ke lokasi pilihan" title="Kembali ke lokasi pilihan" onClick={()=>setResetMap(value=>value+1)}><Compass size={19}/></button><Popover.Root open={settings} onOpenChange={setSettings}><Popover.Trigger asChild><button type="button" aria-label="Pengaturan lapisan hujan"><SlidersHorizontal size={19}/></button></Popover.Trigger><Popover.Portal><Popover.Content className="wx-layer-settings" side="left" align="start" sideOffset={10} aria-label="Pengaturan lapisan hujan"><strong>Lapisan estimasi hujan</strong><label>Transparansi<input type="range" min={.25} max={1} step={.05} value={opacity} onChange={event=>setOpacity(Number(event.target.value))}/></label><p>Biru dan hijau ringan, kuning dan jingga sedang, merah dan ungu lebih kuat. Arti warna tersedia di tab Hujan.</p></Popover.Content></Popover.Portal></Popover.Root></div>
      <button type="button" className="wx-alert-pill" data-warning={activeAlerts.length>0} aria-label={alertLabel} title={alertLabel} onClick={()=>chooseTab('alerts')}><TriangleAlert size={16}/><span className="wx-alert-label">{alertLabel}</span></button>
      {desktop&&<div className="wx-rain-player"><RainTimeControls {...timelineProps}/></div>}
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}><DialogContent className="wx-info-dialog" closeLabel="Tutup informasi data"><DialogTitle>Langit, peta, dan sumbernya.</DialogTitle><DialogDescription>Tiga informasi berbeda untuk melihat Jombang dengan konteks yang jelas.</DialogDescription><div className="wx-source-list"><article><CloudRain size={21}/><div><h3>Peta estimasi hujan</h3><p>LibreWXR menggabungkan pengamatan radar, estimasi satelit, dan model. Untuk Jombang, tampilan ini tidak dijanjikan sebagai radar darat. Riwayat dan prakiraan pendek memiliki label waktu berbeda.</p><a href="https://librewxr.net/" target="_blank" rel="noopener noreferrer">LibreWXR<ExternalLink size={12}/></a><span> · </span><a href="https://registry.opendata.aws/noaa-ghe/" target="_blank" rel="noopener noreferrer">NOAA Enterprise Rain Rate</a></div></article><article><Compass size={21}/><div><h3>Prakiraan sekitar titik pilihan</h3><p>Open-Meteo menggunakan model cuaca. Koordinat kamera menentukan area permintaan, bukan jaminan hujan tepat di kamera. Peluang hujan berlaku untuk jam prakiraan.</p><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo · CC BY 4.0<ExternalLink size={12}/></a></div></article><article><TriangleAlert size={21}/><div><h3>Peringatan resmi</h3><p>Peringatan dini cuaca berasal dari feed CAP BMKG. Data gagal dimuat tidak berarti tidak ada peringatan.</p><a href="https://data.bmkg.go.id/peringatan-dini-cuaca/" target="_blank" rel="noopener noreferrer">Sumber: BMKG<ExternalLink size={12}/></a></div></article></div><p className="wx-model-note">Area kosong pada peta belum memastikan tidak hujan. Tidak ada penentuan banjir atau jalan aman dari warna peta. Batas wilayah: <a href="https://github.com/cahyadsn/wilayah" target="_blank" rel="noopener noreferrer">Cahya DSN / Kemendagri 2022, MIT</a>.</p>{shareFallback&&<label className="wx-share-fallback">Salin tautan lokasi<Input readOnly value={shareFallback} onFocus={event=>event.target.select()}/></label>}</DialogContent></Dialog>
      {notice&&<div className="wx-notice" role="status" aria-live="polite"><Check size={15}/>{notice}</div>}
      <span className="wx-map-credit">ESTIMASI HUJAN · LIBREWXR / NOAA / OPEN-METEO</span>
      </div>
    </main>
    </div>
    {entry.visible&&<WeatherEntryLoading progress={entry.progress} status={entry.status} leaving={entry.leaving} onSkip={entry.dismiss}/>}
  </div></MotionConfig></LazyMotion>;
}
