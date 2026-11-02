'use client';
import dynamic from 'next/dynamic';
import {useCallback,useDeferredValue,useEffect,useMemo,useRef,useState} from 'react';
import {Camera as CameraIcon,ArrowUpRight,Search,Star,MapPin,Map,LayoutGrid,ArrowRight,ChevronRight,Share2,Check,X,Info,Compass,Clock3,TriangleAlert,LocateFixed,Maximize} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {CameraPlayer} from '@/components/camera-player';
import {auditTime,positionLabel,SOURCE_URL} from '@/lib/presentation';
import type {Camera} from '@/lib/catalog';

const MapView=dynamic(()=>import('@/components/camera-map'),{ssr:false,loading:()=> <div className="map-loading"><Compass size={30}/><strong>Menyiapkan peta Jombang</strong><span>Daftar kamera sudah bisa dijelajahi.</span></div>});
const CATEGORIES=['Semua','Area Publik','Persimpangan','Perbatasan','Jalan Perkotaan'];
const FAVORITES_KEY='pantau-jombang:favorites:v1';

export function Viewer({cameras}:{cameras:Camera[]}){
  const [selectedId,setSelectedId]=useState<number|null>(null);const [view,setView]=useState<'map'|'list'>('map');
  const [query,setQuery]=useState('');const deferredQuery=useDeferredValue(query);const [category,setCategory]=useState('Semua');
  const [favorites,setFavorites]=useState<number[]>([]);const [onlyFavorites,setOnlyFavorites]=useState(false);const [ready,setReady]=useState(false);
  const [infoOpen,setInfoOpen]=useState(false);const [copied,setCopied]=useState(false);const [shareFallback,setShareFallback]=useState('');
  const [hasViewedMap,setHasViewedMap]=useState(false);
  const selected=cameras.find(c=>c.id===selectedId)||null;const featured=cameras.find(c=>c.id===96)!;
  const detailHeading=useRef<HTMLHeadingElement>(null);const returnFocus=useRef<HTMLElement|null>(null);const homeButton=useRef<HTMLButtonElement>(null);
  const filtered=useMemo(()=>cameras.filter(c=>(category==='Semua'||c.category===category)&&(!onlyFavorites||favorites.includes(c.id))&&(`${c.name} ${c.aliases.join(' ')} ${c.id}`.toLocaleLowerCase('id').includes(deferredQuery.toLocaleLowerCase('id')))),[cameras,category,onlyFavorites,favorites,deferredQuery]);
  const mapped=cameras.filter(c=>c.position).length;
  useEffect(()=>{if(ready&&view==='map')setHasViewedMap(true);},[ready,view]);
  useEffect(()=>{
    function readLocation(){const params=new URLSearchParams(window.location.search);const id=Number(params.get('camera'));setSelectedId(cameras.some(c=>c.id===id)?id:null);setCategory(CATEGORIES.includes(params.get('category')||'')?params.get('category')!:'Semua');setView(params.get('view')==='list'?'list':'map');setQuery((params.get('q')||'').slice(0,120));}
    readLocation();
    try{const saved=JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]');if(Array.isArray(saved))setFavorites(saved.filter(id=>Number.isInteger(id)&&cameras.some(c=>c.id===id)));}catch{}
    setReady(true);window.addEventListener('popstate',readLocation);return()=>window.removeEventListener('popstate',readLocation);
  },[cameras]);
  useEffect(()=>{if(!ready)return;try{localStorage.setItem(FAVORITES_KEY,JSON.stringify(favorites));}catch{}},[favorites,ready]);
  useEffect(()=>{if(!ready)return;const url=new URL(window.location.href);url.search='';if(selectedId)url.searchParams.set('camera',String(selectedId));if(category!=='Semua')url.searchParams.set('category',category);if(view==='list')url.searchParams.set('view','list');if(query)url.searchParams.set('q',query);window.history.replaceState(null,'',url.pathname+url.search);},[selectedId,category,view,query,ready]);
  useEffect(()=>{setCopied(false);setShareFallback('');if(selectedId)detailHeading.current?.focus({preventScroll:true});},[selectedId]);
  useEffect(()=>{if(!copied)return;const timer=setTimeout(()=>setCopied(false),2500);return()=>clearTimeout(timer);},[copied]);
  const closePanel=useCallback(()=>{setSelectedId(null);requestAnimationFrame(()=>{const target=returnFocus.current;if(target?.isConnected&&target.getBoundingClientRect().width)target.focus({preventScroll:true});else homeButton.current?.focus();});},[]);
  const select=useCallback((camera:Camera)=>{returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;setSelectedId(camera.id);},[]);
  const toggleFavorite=(id:number)=>setFavorites(items=>items.includes(id)?items.filter(v=>v!==id):[...items,id]);
  function changeView(next:'map'|'list',favorite=false){setView(next);setOnlyFavorites(favorite);}
  async function share(){const value=window.location.href;try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setShareFallback(value);}}
  return <div className="explorer-app" data-view={view} data-panel={selected?'open':'closed'}>
    <a href="#camera-list" className="skip-link">Langsung ke daftar kamera</a>
    <header className="app-header"><a className="brand" href="/" aria-label="Pantau Jombang, beranda"><span className="brand-icon"><CameraIcon size={22}/></span><span>Pantau <strong>Jombang<span>.</span></strong></span><span className="brand-label">CCTV PUBLIK</span></a>
      <nav className="view-switch" aria-label="Tampilan kamera"><Button ref={homeButton} variant="ghost" aria-pressed={view==='map'&&!onlyFavorites} className={view==='map'&&!onlyFavorites?'active':''} onClick={()=>changeView('map')}><Map size={16}/>Peta</Button><Button variant="ghost" aria-pressed={view==='list'&&!onlyFavorites} className={view==='list'&&!onlyFavorites?'active':''} onClick={()=>changeView('list')}><LayoutGrid size={16}/>Daftar</Button><Button variant="ghost" aria-pressed={onlyFavorites} className={onlyFavorites?'active':''} onClick={()=>changeView('list',true)}><Star size={16}/>Favorit<span className="favorite-count">{favorites.length}</span></Button></nav>
      <div className="header-actions"><Button variant="ghost" className="data-info-trigger" aria-label="Tentang data kamera dan peta" onClick={()=>setInfoOpen(true)}><Info size={16}/><span>Tentang data</span></Button><a className="official-link" href={SOURCE_URL} target="_blank" rel="noreferrer">Sumber resmi<ArrowUpRight size={15}/></a></div>
    </header>
    <main className="explorer-workspace">
      <aside className="explorer-sidebar" aria-label="Daftar lokasi kamera">
        <div className="sidebar-intro"><p className="eyebrow">JELAJAHI SUDUT KOTA</p><h1>Jombang, lebih dekat.</h1><p>Temukan kamera di tempat yang ingin kamu lihat.</p></div>
        <div className="search-wrap"><Search size={17}/><Input value={query} maxLength={120} onChange={e=>setQuery(e.target.value)} placeholder="Cari lokasi atau nomor kamera" aria-label="Cari lokasi atau nomor kamera"/>{query&&<Button variant="ghost" size="icon" aria-label="Hapus pencarian" onClick={()=>setQuery('')}><X size={15}/></Button>}</div>
        <div className="category-filters" aria-label="Kategori kamera">{CATEGORIES.map(value=><Button key={value} variant="outline" aria-pressed={category===value} className={category===value?'filter-active':''} onClick={()=>setCategory(value)}>{value}</Button>)}</div>
        <div className="list-summary"><span>{filtered.length} kamera{onlyFavorites?' favorit':''}</span><span>{filtered.filter(c=>c.position).length} pada peta</span></div>
        <div className="camera-list" id="camera-list" tabIndex={-1}>{filtered.map(camera=><div className={`camera-row ${selectedId===camera.id?'active':''}`} key={camera.id}><Button variant="ghost" className="camera-option" aria-pressed={selectedId===camera.id} onClick={()=>select(camera)}><span className={`camera-tile ${camera.id===96?'hd-tile':''}`}><CameraIcon size={18}/>{camera.id===96&&<small>HD</small>}</span><span className="camera-name"><strong>{camera.name}</strong><span>{camera.category}</span>{!camera.position&&<span className="position-hint">{camera.positionStatus==='conflict'?'Titik perlu dikonfirmasi':'Belum ada titik peta'}</span>}</span><ChevronRight className="row-chevron" size={15}/></Button><Button variant="ghost" size="icon" className={`row-favorite ${favorites.includes(camera.id)?'is-favorite':''}`} aria-pressed={favorites.includes(camera.id)} aria-label={`${favorites.includes(camera.id)?'Hapus':'Simpan'} favorit ${camera.name}`} onClick={()=>toggleFavorite(camera.id)}><Star size={15} fill={favorites.includes(camera.id)?'currentColor':'none'}/></Button></div>)}
          {!filtered.length&&<div className="empty-list"><Search size={25}/><strong>{onlyFavorites?'Belum ada favorit yang cocok':'Kamera belum ditemukan'}</strong><p>{onlyFavorites?'Simpan kamera dengan ikon bintang, atau coba kategori lain.':'Coba nama lokasi lain atau hapus filter pencarian.'}</p><Button variant="outline" onClick={()=>{setQuery('');setCategory('Semua');setOnlyFavorites(false);}}>Tampilkan semua kamera</Button></div>}
        </div>
        <div className="sidebar-foot"><div><span className="independent-dot"/>Penampil independen</div><Button variant="ghost" className="sidebar-data-note" onClick={()=>setInfoOpen(true)}><Info size={13}/>Lokasi dan kualitas mengikuti sumber</Button></div>
      </aside>
      <section className="explorer-content" aria-label={view==='map'?'Peta kamera Jombang':'Galeri kamera Jombang'}>
        <div className="map-view">{hasViewedMap?<MapView cameras={filtered} selected={selected} onSelect={select}/>:null}</div>
        <div className="gallery-view"><div className="gallery-heading"><p className="eyebrow">{onlyFavorites?'KOLEKSI PRIBADIMU':'KAMERA RUANG PUBLIK'}</p><h2>{onlyFavorites?'Sudut kota pilihanmu.':'Lihat Jombang dari dekat.'}</h2><p>Foto di katalog adalah snapshot audit bertanggal. Buka kamera untuk mencoba live.</p></div><div className="camera-grid">{filtered.map(camera=><article className={`gallery-card ${selectedId===camera.id?'selected':''}`} key={camera.id}><Button variant="ghost" className="gallery-select" onClick={()=>select(camera)} aria-label={`Buka kamera ${camera.name}`}><div className="gallery-photo">{camera.snapshot?<img src={camera.snapshot.url} alt={`Snapshot audit ${camera.name}`} width={camera.snapshot.width} height={camera.snapshot.height} loading="lazy"/>:<span className="gallery-empty"><CameraIcon size={28}/>Snapshot belum tersedia</span>}<span className="gallery-photo-label">SNAPSHOT AUDIT</span>{camera.resolution?.[0]===1920&&<span className="gallery-hd">1080p saat audit</span>}</div><div className="gallery-caption"><span>{camera.category}</span><h3>{camera.name}</h3><p>{camera.snapshot?auditTime(camera.snapshot.capturedAt):'Tidak ada pemandangan saat audit'}</p></div></Button><Button variant="outline" size="icon" className={`gallery-favorite ${favorites.includes(camera.id)?'is-favorite':''}`} aria-label={`${favorites.includes(camera.id)?'Hapus':'Simpan'} favorit ${camera.name}`} aria-pressed={favorites.includes(camera.id)} onClick={()=>toggleFavorite(camera.id)}><Star size={16} fill={favorites.includes(camera.id)?'currentColor':'none'}/></Button></article>)}</div>{!filtered.length&&<div className="gallery-no-results"><Search size={28}/><h3>Belum ada kamera di tampilan ini.</h3><p>Ubah pencarian atau simpan lokasi favorit dengan ikon bintang.</p></div>}</div>
        {!selected&&view==='map'&&<article className="featured-camera"><div className="featured-top"><span className="eyebrow">SATU SUDUT UNTUK MEMULAI</span><span className="featured-quality">SUMBER 1080p</span></div><Button variant="ghost" className="featured-open" onClick={()=>select(featured)} aria-label="Buka kamera Perbatasan Mojoagung Barat"><div className="featured-image"><img src={featured.snapshot!.url} alt="Snapshot audit jalan Perbatasan Mojoagung Barat" width={featured.snapshot!.width} height={featured.snapshot!.height}/><span><Clock3 size={11}/>Snapshot audit · 2 Nov 2026</span></div><div className="featured-caption"><div><span>PERBATASAN</span><h2>Gerbang timur Jombang.</h2><p>Perbatasan Mojoagung (Barat)</p></div><span className="featured-arrow"><ArrowRight size={20}/></span></div></Button></article>}
        {selected&&<section className="camera-detail" aria-label={`Detail kamera ${selected.name}`}>
          <div className="detail-drag-handle" aria-hidden="true"/>
          <div className="detail-heading"><div><p className="eyebrow">{selected.category.toUpperCase()}</p><h2 ref={detailHeading} tabIndex={-1}>{selected.name}</h2></div><Button variant="ghost" size="icon" aria-label="Tutup detail kamera" onClick={closePanel}><X size={19}/></Button></div>
          <div className="detail-quality"><span>{selected.resolution?`${selected.resolution[0]} × ${selected.resolution[1]} saat audit`:'Resolusi belum diketahui'}</span><span>Monitor {selected.id}</span></div>
          <CameraPlayer key={selected.id} camera={selected}/>
          <div className={`location-note ${!selected.position?'location-unresolved':''}`}>{selected.position?<MapPin size={16}/>:<TriangleAlert size={16}/>}<div><strong>{positionLabel(selected.positionStatus)}</strong><p>{selected.position?'Titik berasal dari katalog publik, belum diverifikasi di lapangan.':selected.positionStatus==='conflict'?'Sumber mencantumkan dua titik berbeda untuk kamera ini. Kamera tetap tersedia tanpa marker pasti.':'Kamera ini belum memiliki koordinat dalam katalog sumber. Tidak ditampilkan sebagai titik peta.'}</p></div></div>
          <div className="detail-actions"><Button variant="outline" aria-pressed={favorites.includes(selected.id)} onClick={()=>toggleFavorite(selected.id)}><Star size={16} fill={favorites.includes(selected.id)?'currentColor':'none'}/>{favorites.includes(selected.id)?'Tersimpan':'Simpan favorit'}</Button><Button variant="outline" onClick={()=>void share()}>{copied?<Check size={16}/>:<Share2 size={16}/>} {copied?'Tautan disalin':'Bagikan'}</Button></div>
          {shareFallback&&<div className="share-fallback"><label htmlFor="share-link">Salin tautan kamera</label><Input id="share-link" readOnly value={shareFallback} onFocus={e=>e.target.select()}/></div>}
          <a href={SOURCE_URL} className="detail-source" target="_blank" rel="noreferrer">Sumber: Dinas Kominfo Kabupaten Jombang<ArrowUpRight size={13}/></a>
        </section>}
        <div className="map-credit"><span>JOMBANG, JAWA TIMUR</span><span>Ruang publik, lebih mudah dilihat.</span></div>
      </section>
    </main>
    <Dialog open={infoOpen} onOpenChange={setInfoOpen}><DialogContent className="data-dialog"><DialogTitle>Tentang kamera dan peta</DialogTitle><DialogDescription>Pantau Jombang adalah penampil independen untuk menjelajahi CCTV publik Kabupaten Jombang.</DialogDescription><div className="data-stats"><div><strong>{cameras.length}</strong><span>kamera unik</span></div><div><strong>{mapped}</strong><span>titik sumber</span></div><div><strong>{cameras.length-mapped}</strong><span>perlu koordinat</span></div></div><p>Data digabung dari katalog v1 dan v2, lalu dideduplikasi berdasarkan monitor. Dua kamera memiliki konflik titik dan 13 belum memiliki koordinat. Titik tersebut tidak ditebak.</p><p>Foto audit diambil pada <strong>2 November 2026</strong> dan selalu diberi label snapshot. Foto itu bukan bukti kondisi saat ini. Kualitas live mengikuti sumber, termasuk batas resolusi dan FPS.</p><p>Jika koneksi HTTPS sumber tidak valid atau kamera tidak merespons, live tidak dipaksakan. Foto audit tetap tersedia untuk menjelajahi lokasinya.</p><a href={SOURCE_URL} target="_blank" rel="noreferrer" className="dialog-source">Kunjungi sumber resmi<ArrowUpRight size={14}/></a></DialogContent></Dialog>
  </div>;
}
