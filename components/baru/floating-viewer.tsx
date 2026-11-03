'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {startTransition,useCallback,useDeferredValue,useEffect,useMemo,useRef,useState} from 'react';
import {Collapsible} from 'radix-ui';
import {Camera as CameraIcon,Search,Star,MapPin,Map,LayoutGrid,ChevronRight,ChevronDown,X,Info,Compass,ArrowRight,Check,SlidersHorizontal,ArrowUpRight,PanelLeftClose,PanelLeftOpen} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog,DialogTrigger,DialogClose,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {CategorySelect,ExplorerTip,ExplorerTooltip} from '@/components/ui/explorer-controls';
import {CameraPlayer} from './camera-player';
import {useCameraHealth} from './use-camera-health';
import {CameraDetailPanel} from '@/components/camera-detail-panel';
import {useExplorerMobileNav,type MobileTab} from '@/components/mobile-nav';
import {ThemeToggle} from '@/components/theme-toggle';
import {BrandLogo} from '@/components/brand-logo';
import {PrivacyButton} from '@/components/visitor-analytics';
import {auditTime} from '@/lib/presentation';
import type {Camera} from '@/lib/catalog';

const MapView=dynamic(()=>import('./camera-map'),{ssr:false,loading:()=> <div className="map-loading"><span className="map-loading-orbit"><Compass size={28}/></span><strong>Menyiapkan ruang jelajahmu</strong><span>Kamera sudah bisa dipilih dari panel lokasi.</span></div>});
const CATEGORIES=['Semua','Area Publik','Persimpangan','Perbatasan','Jalan Perkotaan'];
const FAVORITES_KEY='pantau-jombang:favorites:v1';

function CameraSearch({query,onChange,className=''}:{query:string;onChange:(value:string)=>void;className?:string}){
  const input=useRef<HTMLInputElement>(null);
  return <div className={`search-wrap ${className}`}><Search size={18} aria-hidden="true"/><Input ref={input} type="search" enterKeyHint="search" autoComplete="off" value={query} maxLength={120} onChange={event=>onChange(event.target.value)} placeholder="Cari lokasi atau nomor kamera" aria-label="Cari lokasi atau nomor kamera"/>{query&&<Button variant="ghost" size="icon" aria-label="Hapus pencarian" onClick={()=>{onChange('');input.current?.focus();}}><X size={17}/></Button>}</div>;
}

function DataNotes({total,mapped}:{total:number;mapped:number}){
  return <div className="explorer-data-notes"><strong>Tentang kamera dan peta</strong><p>{total} kamera publik · {mapped} titik peta · {total-mapped} kamera tanpa titik pasti.</p><p>Koordinat mengikuti katalog dan belum seluruhnya diverifikasi di lapangan. Titik yang belum tersedia atau berkonflik tidak ditebak.</p><p>Foto sampul adalah arsip audit 2 November 2026, bukan kondisi saat ini. Tayangan dan kualitas koneksi mengikuti ketersediaan kamera.</p><p><Link href="/privasi">Informasi privasi</Link> · <PrivacyButton/></p></div>;
}

export function FloatingViewer({cameras}:{cameras:Camera[]}){
  const [selectedId,setSelectedId]=useState<number|null>(null);
  const [view,setView]=useState<'map'|'list'>('map');
  const [presentation,setPresentation]=useState<'compact'|'focus'>('compact');
  const [query,setQuery]=useState('');const deferredQuery=useDeferredValue(query);
  const [category,setCategory]=useState('Semua');
  const [favorites,setFavorites]=useState<number[]>([]);const [onlyFavorites,setOnlyFavorites]=useState(false);
  const [ready,setReady]=useState(false);const [infoOpen,setInfoOpen]=useState(false);const [dataOpen,setDataOpen]=useState(false);
  const [filterOpen,setFilterOpen]=useState(false);
  const [sidebarOpen,setSidebarOpen]=useState(true);const [desktop,setDesktop]=useState(false);
  const panelTrigger=useRef<HTMLButtonElement>(null);
  const [hasViewedMap,setHasViewedMap]=useState(false);const [notice,setNotice]=useState('');const [entrance,setEntrance]=useState(false);
  const {health,report:reportHealth}=useCameraHealth(cameras,ready&&view==='map');
  const explorer=useRef<HTMLDivElement>(null);const detailHeading=useRef<HTMLHeadingElement>(null);const cameraList=useRef<HTMLDivElement>(null);const returnFocus=useRef<HTMLElement|null>(null);const homeButton=useRef<HTMLButtonElement>(null);
  const lastPointer=useRef(false);
  const selected=cameras.find(camera=>camera.id===selectedId)||null;
  const mapped=useMemo(()=>cameras.filter(camera=>camera.position).length,[cameras]);
  const filtered=useMemo(()=>cameras.filter(camera=>(category==='Semua'||camera.category===category)&&(!onlyFavorites||favorites.includes(camera.id))&&`${camera.name} ${camera.aliases.join(' ')} ${camera.id}`.toLocaleLowerCase('id').includes(deferredQuery.toLocaleLowerCase('id'))),[cameras,category,onlyFavorites,favorites,deferredQuery]);

  useEffect(()=>{
    const mobile=window.matchMedia('(max-width:899px)');const viewport=window.visualViewport;
    const update=()=>{
      setDesktop(!mobile.matches);
      const element=explorer.current;if(!element)return;
      if(!mobile.matches){element.style.removeProperty('--explorer-viewport-height');setFilterOpen(false);return;}
      // A virtual keyboard can shrink VisualViewport without changing 100dvh.
      // Preserve the browser's own magnification/panning when the user zooms.
      if(viewport&&viewport.scale===1)element.style.setProperty('--explorer-viewport-height',`${Math.round(viewport.height)}px`);
    };
    update();viewport?.addEventListener('resize',update);window.addEventListener('resize',update);mobile.addEventListener('change',update);
    return()=>{viewport?.removeEventListener('resize',update);window.removeEventListener('resize',update);mobile.removeEventListener('change',update);};
  },[]);
  useEffect(()=>{if(ready&&view==='map')setHasViewedMap(true);},[ready,view]);
  useEffect(()=>{
    function readLocation(){
      const params=new URLSearchParams(window.location.search);const id=Number(params.get('camera'));
      setSelectedId(cameras.some(camera=>camera.id===id)?id:null);
      setCategory(CATEGORIES.includes(params.get('category')||'')?params.get('category')!:'Semua');
      setView(params.get('view')==='list'?'list':'map');setOnlyFavorites(params.get('favorites')==='1');setQuery((params.get('q')||'').slice(0,120));
    }
    readLocation();
    try{const saved=JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]');if(Array.isArray(saved))setFavorites(saved.filter(id=>Number.isInteger(id)&&cameras.some(camera=>camera.id===id)));}catch{/* Collection remains usable in memory. */}
    setReady(true);window.addEventListener('popstate',readLocation);return()=>window.removeEventListener('popstate',readLocation);
  },[cameras]);
  useEffect(()=>{if(!ready)return;try{localStorage.setItem(FAVORITES_KEY,JSON.stringify(favorites));}catch{}},[favorites,ready]);
  useEffect(()=>{
    if(!ready)return;const url=new URL(window.location.href);url.search='';
    if(selectedId)url.searchParams.set('camera',String(selectedId));if(category!=='Semua')url.searchParams.set('category',category);
    if(view==='list')url.searchParams.set('view','list');if(onlyFavorites)url.searchParams.set('favorites','1');if(query)url.searchParams.set('q',query);
    window.history.replaceState(null,'',url.pathname+url.search);
  },[selectedId,category,view,query,onlyFavorites,ready]);
  useEffect(()=>{if(selectedId){detailHeading.current?.focus({preventScroll:true});cameraList.current?.querySelector('.camera-row.active')?.scrollIntoView({block:'nearest',behavior:'auto'});}},[selectedId]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),2600);return()=>clearTimeout(timer);},[notice]);
  const closePanel=useCallback(()=>{
    setSelectedId(null);setPresentation('compact');
    requestAnimationFrame(()=>{const target=returnFocus.current;if(target?.isConnected&&target.getBoundingClientRect().width)target.focus({preventScroll:true});else if(homeButton.current?.getBoundingClientRect().width)homeButton.current.focus();else document.querySelector<HTMLElement>('.floating-dock-map')?.focus({preventScroll:true});});
  },[]);
  const select=useCallback((camera:Camera)=>{returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setEntrance(lastPointer.current);setPresentation('compact');setSelectedId(camera.id);},[]);
  function toggleFavorite(id:number){const exists=favorites.includes(id);setFavorites(items=>items.includes(id)?items.filter(value=>value!==id):[...items,id]);setNotice(exists?'Kamera dihapus dari favorit':'Kamera disimpan ke favorit');}
  function changeView(next:'map'|'list',favorite=false){setView(next);setOnlyFavorites(favorite);}
  const changeMobileTab=useCallback((tab:MobileTab)=>{
    if(tab==='info')setInfoOpen(true);
    else startTransition(()=>{setView(tab==='map'?'map':'list');setOnlyFavorites(tab==='favorites');});
  },[]);
  useExplorerMobileNav({active:infoOpen?'info':onlyFavorites?'favorites':view,onChange:changeMobileTab,hidden:!!selected});
  function toggleSidebar(open:boolean){
    setSidebarOpen(open);
    requestAnimationFrame(()=>{if(open)cameraList.current?.closest('aside')?.querySelector<HTMLInputElement>('input')?.focus();else panelTrigger.current?.focus();});
  }
  function resetFilters(){setQuery('');setCategory('Semua');}
  const favoriteButton=(camera:Camera,className:string)=><ExplorerTip label={favorites.includes(camera.id)?'Hapus dari favorit':'Simpan ke favorit'}><Button variant="ghost" size="icon" className={`${className} ${favorites.includes(camera.id)?'is-favorite':''}`} aria-pressed={favorites.includes(camera.id)} aria-label={`${favorites.includes(camera.id)?'Hapus':'Simpan'} favorit ${camera.name}`} onClick={()=>toggleFavorite(camera.id)}><Star size={16} fill={favorites.includes(camera.id)?'currentColor':'none'}/></Button></ExplorerTip>;
  const empty=<div className="explorer-empty"><span className="empty-symbol">{onlyFavorites&&!favorites.length?<Star size={27}/>:<Search size={27}/>}</span><h3>{onlyFavorites&&!favorites.length?'Kamera pilihanmu, di sini.':'Belum ada kamera yang cocok'}</h3><p>{onlyFavorites&&!favorites.length?'Simpan lokasi dengan tombol bintang agar mudah ditemukan kembali.':'Coba nama lokasi lain atau hapus filter yang sedang digunakan.'}</p><Button variant="outline" onClick={()=>{resetFilters();if(onlyFavorites&&!favorites.length)changeView('map');}}>{onlyFavorites&&!favorites.length?'Jelajahi kamera':'Hapus filter'}<ArrowRight size={15}/></Button></div>;

  return <ExplorerTooltip.Provider delayDuration={450} skipDelayDuration={250}>
    <div ref={explorer} className="explorer-app explorer-desktop-upgrade floating-workspace" data-sidebar={sidebarOpen?'open':'closed'} data-view={view} data-panel={selected?'open':'closed'} data-presentation={presentation} data-keyboard={!lastPointer.current||undefined} onPointerDownCapture={()=>{lastPointer.current=true;}} onKeyDownCapture={()=>{lastPointer.current=false;}}>
      <a href="#camera-list" className="skip-link" onClick={event=>{event.preventDefault();if(window.matchMedia('(max-width:899px)').matches)changeView('list');else setSidebarOpen(true);requestAnimationFrame(()=>cameraList.current?.focus());}}>Langsung ke daftar kamera</a>
      <header className="app-header">
        <Link className="site-brand-link floating-brand" href="/" aria-label="Pantau Jombang, beranda"><BrandLogo size="compact" noTagline/><span className="floating-brand-caption"><span>RUANG JELAJAH</span>Jombang, Jawa Timur</span></Link>
        <nav className="view-switch" aria-label="Tampilan kamera">
          <span className="floating-tab-indicator" style={{transform:`translateX(${onlyFavorites?200:view==='list'?100:0}%)`}} aria-hidden="true"/>
          <Button ref={homeButton} variant="ghost" aria-pressed={view==='map'&&!onlyFavorites} className={view==='map'&&!onlyFavorites?'active':''} onClick={()=>changeView('map')}><Map size={17}/>Peta</Button>
          <Button variant="ghost" aria-pressed={view==='list'&&!onlyFavorites} className={view==='list'&&!onlyFavorites?'active':''} onClick={()=>changeView('list')}><LayoutGrid size={17}/>Daftar</Button>
          <Button variant="ghost" aria-pressed={onlyFavorites} className={onlyFavorites?'active':''} onClick={()=>changeView('list',true)}><Star size={17}/>Favorit<span className="favorite-count">{favorites.length}</span></Button>
        </nav>
        <div className="header-actions"><ThemeToggle/><ExplorerTip label="Tentang kamera dan peta"><Button variant="ghost" size="icon" aria-label="Tentang kamera dan peta" onClick={()=>setInfoOpen(true)}><Info size={18}/></Button></ExplorerTip></div>
      </header>
      <main className="explorer-workspace">
        <section className="mobile-discovery" aria-label="Pencarian dan filter kamera">
          <div className="mobile-search-row"><CameraSearch query={query} onChange={setQuery}/>
            <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
              <DialogTrigger asChild><Button variant="outline" className="mobile-filter-trigger" aria-label={`Filter kamera${category!=='Semua'?`, kategori ${category}`:''}`}><SlidersHorizontal size={19}/><span>Filter</span>{category!=='Semua'&&<span className="filter-active-dot" aria-hidden="true"/>}</Button></DialogTrigger>
              <DialogContent className="explorer-mobile-dialog mobile-filter-dialog" closeLabel="Tutup filter kamera">
                <div className="explorer-dialog-header"><span className="dialog-sheet-mark" aria-hidden="true"/><p className="eyebrow">SESUAIKAN PANDANGANMU</p><DialogTitle>Filter kamera</DialogTitle><DialogDescription>Pilih kategori lokasi. Hasil langsung mengikuti pilihanmu.</DialogDescription></div>
                <div className="explorer-dialog-body">
                <fieldset className="mobile-filter-options"><legend>Kategori lokasi</legend>{CATEGORIES.map(value=><label key={value} className="mobile-category-option" data-selected={category===value}><input type="radio" name="mobile-camera-category" value={value} checked={category===value} onChange={()=>setCategory(value)}/><span>{value==='Semua'?'Semua kategori':value}</span>{category===value&&<Check size={17} aria-hidden="true"/>}</label>)}</fieldset>
                <div className="mobile-filter-summary" role="status" aria-live="polite">{filtered.length} kamera cocok dengan pencarian dan filter.</div>
                </div>
                <div className="explorer-dialog-footer mobile-filter-actions"><Button variant="outline" onClick={resetFilters}>Reset</Button><DialogClose asChild><Button>Selesai<Check size={17}/></Button></DialogClose></div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="mobile-search-summary"><span role="status" aria-live="polite">{filtered.length} kamera{onlyFavorites?' favorit':''}{category!=='Semua'?` · ${category}`:''}</span>{view==='map'?<button type="button" onClick={()=>changeView('list',onlyFavorites)}>Lihat daftar<ArrowUpRight size={14}/></button>:query||category!=='Semua'?<button type="button" onClick={resetFilters}>Reset filter<X size={13}/></button>:<span className="mobile-archive-note">Sampul adalah arsip</span>}</div>
        </section>
        <button ref={panelTrigger} type="button" className="floating-panel-trigger" aria-controls="floating-camera-sidebar" aria-expanded={sidebarOpen} onClick={()=>toggleSidebar(true)}><PanelLeftOpen size={18}/><span>Jelajahi lokasi</span><span className="floating-trigger-count">{filtered.length}</span></button>
        <aside id="floating-camera-sidebar" className="explorer-sidebar" aria-label="Daftar lokasi kamera" inert={desktop&&!sidebarOpen} aria-hidden={desktop&&!sidebarOpen}>
          <div className="sidebar-intro"><div className="floating-panel-topline"><p className="eyebrow"><span/>KOTAMU, DALAM PANDANGAN</p><Button variant="ghost" size="icon" className="floating-collapse" aria-label="Ciutkan panel lokasi" aria-controls="floating-camera-sidebar" aria-expanded={sidebarOpen} onClick={()=>toggleSidebar(false)}><PanelLeftClose size={18}/></Button></div><h1>{onlyFavorites?'Sudut favoritmu.':'Cari sudut kota.'}</h1><p>{onlyFavorites?'Lokasi pilihanmu, selalu dekat.':'Jalan yang kamu lewati. Kota yang kamu kenal.'}</p></div>
          <CameraSearch query={query} onChange={setQuery} className="desktop-search-wrap"/>
          <div className="desktop-category-filter"><CategorySelect value={category} onChange={setCategory} options={CATEGORIES}/></div>
          <div className="list-summary"><span>{filtered.length} lokasi{onlyFavorites?' favorit':''}</span>{query||category!=='Semua'?<button type="button" className="reset-filters" onClick={resetFilters}>Reset filter<X size={12}/></button>:<span><MapPin size={12}/>{filtered.filter(camera=>camera.position).length} di peta</span>}</div>
          <div className="camera-list" id="camera-list" ref={cameraList} tabIndex={-1}>
            {filtered.map(camera=><div className={`camera-row ${selectedId===camera.id?'active':''}`} key={camera.id}>
              <Button variant="ghost" className="camera-option" aria-pressed={selectedId===camera.id} onClick={()=>select(camera)}>
                <span className="camera-row-thumbnail">{camera.snapshot?<img src={camera.snapshot.url} width={56} height={44} loading="lazy" decoding="async" alt="Foto arsip audit"/>:<CameraIcon size={20}/>}<span>{camera.snapshot?'ARSIP':'CCTV'}</span></span>
                <span className="camera-tile"><CameraIcon size={18}/></span>
                <span className="camera-name"><strong>{camera.name}</strong><span>{camera.category}</span>{!camera.position&&<span className="position-hint">{camera.positionStatus==='conflict'?'Titik perlu dikonfirmasi':'Belum ada titik peta'}</span>}</span><ChevronRight className="row-chevron" size={14}/>
              </Button>{favoriteButton(camera,'row-favorite')}
            </div>)}
            {!filtered.length&&empty}
          </div>
          <div className="sidebar-foot"><span className="floating-location-mark"><MapPin size={17}/></span><span>Jombang, Jawa Timur<small>{mapped} titik peta · {cameras.length} kamera publik</small></span><ArrowUpRight size={15} aria-hidden="true"/></div>
        </aside>
        <section className="explorer-content" aria-label={view==='map'?'Peta kamera Jombang':'Galeri kamera Jombang'}>
          <div className="map-view" aria-hidden={view!=='map'} inert={view!=='map'}>{hasViewedMap?<MapView cameras={filtered} health={health} selected={selected} onSelect={select} active={view==='map'} sidebarOpen={sidebarOpen}/>:null}</div>
          {view==='list'&&<div className="gallery-view">
            <div className="gallery-heading"><div><p className="eyebrow">{onlyFavorites?'TERSIMPAN UNTUKMU':'JELAJAHI RUANG PUBLIK'}</p><h2>{onlyFavorites?'Sudut kota pilihanmu.':'Jombang dalam pandangan.'}</h2><p>Pilih kamera untuk menonton. Foto sampul adalah arsip audit, bukan live.</p></div><span className="gallery-result-count">{filtered.length}<small>kamera</small></span></div>
            <div className="camera-grid">{filtered.map(camera=><article className={`gallery-card ${selectedId===camera.id?'selected':''}`} key={camera.id}>
              <Button variant="ghost" className="gallery-select" onClick={()=>select(camera)} aria-label={`Buka kamera ${camera.name}`}>
                <div className="gallery-photo">{camera.snapshot?<img src={camera.snapshot.url} alt={`Foto arsip audit ${camera.name}`} width={camera.snapshot.width} height={camera.snapshot.height} loading="lazy" decoding="async"/>:<span className="gallery-empty"><CameraIcon size={28}/>Pilih untuk membuka kamera</span>}<span className="gallery-photo-label">{camera.snapshot?'ARSIP · 2 NOV 2026':'CCTV PUBLIK'}</span>{selectedId===camera.id&&<span className="gallery-selected-label"><Check size={12}/>Sedang dipilih</span>}</div>
                <div className="gallery-caption"><span>{camera.category}</span><h3>{camera.name}</h3><p>{camera.snapshot?auditTime(camera.snapshot.capturedAt):'Foto arsip belum tersedia'}<ArrowRight size={16}/></p></div>
              </Button>{favoriteButton(camera,'gallery-favorite')}
            </article>)}</div>{!filtered.length&&empty}
          </div>}
          {!selected&&view==='map'&&(filtered.length?<div className="map-start-hint"><span><CameraIcon size={19}/></span><div><strong>Sudut mana yang ingin kamu lihat?</strong><p>Pilih titik di peta atau cari kamera di daftar.</p></div></div>:<div className="map-empty-state">{empty}</div>)}
          {selected&&<CameraDetailPanel cameraId={selected.id} label={`Detail kamera ${selected.name}`} presentation={presentation} onPresentationChange={setPresentation} entrance={entrance} heading={
            <div className="detail-heading"><div><p className="eyebrow"><span className="preview-eyebrow-mark"/>{selected.category}<span className="detail-camera-number">CAM {String(selected.id).padStart(2,'0')}</span></p><h2 ref={detailHeading} tabIndex={-1}>{selected.name}</h2></div><ExplorerTip label="Tutup kamera"><Button variant="ghost" size="icon" aria-label="Tutup detail kamera" onClick={closePanel}><X size={18}/></Button></ExplorerTip></div>
          }>
            <CameraPlayer key={selected.id} camera={selected} onHealthChange={reportHealth} presentation={presentation} onPresentationChange={setPresentation} favorite={favorites.includes(selected.id)} onToggleFavorite={()=>toggleFavorite(selected.id)}/>
          </CameraDetailPanel>}
        </section>
      </main>
      <Collapsible.Root open={dataOpen} onOpenChange={setDataOpen} className="explorer-footer">
        <Collapsible.Content className="footer-data-content"><DataNotes total={cameras.length} mapped={mapped}/></Collapsible.Content>
        <Collapsible.Trigger asChild><button type="button" className="footer-bar floating-source-trigger" aria-label="Informasi sumber data"><span><span className="floating-source-dot"/>SUMBER PUBLIK · DISKOMINFO JOMBANG</span><span className="footer-info" aria-hidden="true"><Info size={14}/><ChevronDown size={12}/></span></button></Collapsible.Trigger>
      </Collapsible.Root>
      <div className={`explorer-notice ${notice?'is-visible':''}`} role="status" aria-live="polite">{notice&&<><Check size={15}/>{notice}</>}</div>
      <Dialog open={infoOpen} onOpenChange={setInfoOpen}><DialogContent className="data-dialog explorer-mobile-dialog" closeLabel="Tutup informasi kamera dan peta"><div className="explorer-dialog-header"><span className="dialog-sheet-mark" aria-hidden="true"/><DialogTitle>Tentang kamera dan peta</DialogTitle><DialogDescription>Pantau Jombang adalah penampil independen untuk CCTV publik Jombang.</DialogDescription></div><div className="explorer-dialog-body"><DataNotes total={cameras.length} mapped={mapped}/></div><div className="explorer-dialog-footer"><DialogClose asChild><Button className="dialog-done">Mengerti<Check size={17}/></Button></DialogClose></div></DialogContent></Dialog>
    </div>
  </ExplorerTooltip.Provider>;
}
