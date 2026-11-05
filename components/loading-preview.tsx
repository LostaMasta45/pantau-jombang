'use client';

import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {ArrowLeft, ArrowUpRight, Expand, Pause, Play, RotateCcw, X} from 'lucide-react';
import {LazyMotion, domAnimation} from 'motion/react';
import {BrandLogo} from '@/components/brand-logo';
import {ThemeToggle} from '@/components/theme-toggle';
import {HomeLoadingScreen, loadingConcepts, type LoadingConcept} from '@/components/home-loading-screen';
import {MapLoadingConceptScreen, mapLoadingConcepts, type MapLoadingConcept, type MapLoadingMotion} from '@/components/map-loading-concepts';
import {WeatherLoadingConceptScreen, weatherLoadingConcepts, type WeatherLoadingConcept} from '@/components/weather/weather-loading-concepts';
import './loading-preview.css';

type ExpandedConcept = {kind: 'home'; id: LoadingConcept} | {kind: 'map'; id: MapLoadingConcept} | {kind: 'weather'; id: WeatherLoadingConcept};
const allConcepts = [...loadingConcepts, ...mapLoadingConcepts, ...weatherLoadingConcepts];

export function LoadingPreview() {
  const [replays, setReplays] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState<ExpandedConcept | null>(null);
  const [expandedReplay, setExpandedReplay] = useState(0);
  // A motion lab explicitly previews movement, independently of OS defaults.
  const [mapMotion, setMapMotion] = useState<MapLoadingMotion>('full');
  const [weatherMotion, setWeatherMotion] = useState<MapLoadingMotion>('full');
  const [weatherPaused, setWeatherPaused] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = previousOverflow; };
  }, [expanded]);

  function replay(id: string) {
    setReplays(values => ({...values, [id]: (values[id] ?? 0) + 1}));
  }

  function expand(concept: ExpandedConcept) {
    setExpandedReplay(0);
    setExpanded(concept);
    dialogRef.current?.showModal();
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="loading-lab">
        <header className="loading-lab-header">
          <Link href="/" className="site-brand-link" aria-label="Pantau Jombang, beranda"><BrandLogo noTagline /></Link>
          <div className="loading-lab-header-actions">
            <Link href="/" className="loading-lab-back"><ArrowLeft size={15} aria-hidden="true" />Beranda</Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="loading-concepts" className="loading-lab-main">
          <div className="loading-lab-intro">
            <div>
              <p className="loading-lab-eyebrow"><span />PANTAU MOTION LAB <span className="loading-lab-edition">/ 03</span></p>
              <h1>Langit, peta,<br /><em>dan gerak.</em></h1>
              <p className="loading-lab-description">Empat ide cuaca baru, dari rintik sampai jejak angin.<br />Bergerak otomatis. Pilih suasana yang paling terasa Jombang.</p>
            </div>
            <div className="loading-lab-intro-aside">
              <span className="loading-lab-count">{String(allConcepts.length).padStart(2, '0')}<span>IDE LOADING</span></span>
              <button type="button" className="loading-lab-button" onClick={() => setReplays(values => Object.fromEntries(allConcepts.map(concept => [concept.id, (values[concept.id] ?? 0) + 1])))}><RotateCcw size={15} aria-hidden="true" />Putar ulang semua</button>
            </div>
          </div>
          <nav className="loading-lab-sections" aria-label="Kelompok ide loading"><a href="#ide-cuaca">01 / Cuaca<span>4 ide baru</span></a><a href="#ide-peta">02 / Peta<span>4 ide</span></a><a href="#ide-pembuka">03 / Pembuka &amp; kamera<span>4 ide</span></a></nav>
          <section className="loading-lab-section" id="ide-cuaca" aria-labelledby="weather-concepts-heading">
            <div className="loading-lab-section-heading"><div><p className="loading-lab-eyebrow">01 / MEMBACA LANGIT</p><h2 id="weather-concepts-heading">Cuaca punya <em>cerita.</em></h2></div><div className="loading-lab-map-options"><p>Matahari, awan, rintik, dan angin.<br />Gerakan penuh aktif untuk pratinjau; bisa diringankan atau dijeda.</p><div className="loading-lab-motion-options" role="group" aria-label="Gerakan pratinjau cuaca"><button type="button" className="loading-lab-button" aria-pressed={weatherMotion==='full'} onClick={()=>setWeatherMotion('full')}>Gerakan penuh</button><button type="button" className="loading-lab-button" aria-pressed={weatherMotion==='reduced'} onClick={()=>setWeatherMotion('reduced')}>Gerakan ringan</button><button type="button" className="loading-lab-button" onClick={()=>setWeatherPaused(value=>!value)} aria-pressed={weatherPaused}>{weatherPaused?<Play size={14}/>:<Pause size={14}/>} {weatherPaused?'Putar':'Jeda'}</button></div></div></div>
            <div className="loading-lab-grid">
              {weatherLoadingConcepts.map((concept,index)=><article className="loading-lab-card" key={concept.id} aria-labelledby={`concept-${concept.id}`}>
                <div className="loading-lab-card-heading"><span className="loading-lab-number">0{index+1}</span><div><h3 id={`concept-${concept.id}`}>{concept.name}</h3><p>{concept.description}</p></div><span className="loading-lab-style">{concept.style}</span></div>
                <div className="loading-lab-canvas"><WeatherLoadingConceptScreen key={replays[concept.id]??0} concept={concept.id} motion={weatherMotion} paused={weatherPaused}/></div>
                <footer className="loading-lab-card-footer"><span><span className="loading-lab-loop-dot"/>{weatherPaused?'Dijeda':'Loop otomatis'}</span><div><button type="button" className="loading-lab-button" onClick={()=>replay(concept.id)} aria-label={`Putar ulang ${concept.name}`}><RotateCcw size={14} aria-hidden="true"/><span>Putar ulang</span></button><button type="button" className="loading-lab-icon-button" onClick={()=>expand({kind:'weather',id:concept.id})} aria-label={`Layar penuh ${concept.name}`} title="Layar penuh"><Expand size={16} aria-hidden="true"/></button></div></footer>
              </article>)}
            </div>
          </section>
          <section className="loading-lab-section" id="ide-peta" aria-labelledby="map-concepts-heading">
            <div className="loading-lab-section-heading"><div><p className="loading-lab-eyebrow">02 / MENJELAJAHI KOTA</p><h2 id="map-concepts-heading">Peta mulai <em>terbuka.</em></h2></div><div className="loading-lab-map-options"><p>Potongan jalan, lipatan, dan titik lokasi.<br />Pilih gerakan yang nyaman untuk pratinjaumu.</p><div className="loading-lab-motion-options" role="group" aria-label="Gerakan pratinjau peta"><button type="button" className="loading-lab-button" aria-pressed={mapMotion === 'full'} onClick={() => setMapMotion('full')}>Gerakan penuh</button><button type="button" className="loading-lab-button" aria-pressed={mapMotion === 'reduced'} onClick={() => setMapMotion('reduced')}>Gerakan ringan</button></div></div></div>
            <div className="loading-lab-grid">
              {mapLoadingConcepts.map((concept, index) => <article className="loading-lab-card" key={concept.id} aria-labelledby={`concept-${concept.id}`}>
                <div className="loading-lab-card-heading">
                  <span className="loading-lab-number">0{index + 1}</span>
                  <div><h3 id={`concept-${concept.id}`}>{concept.name}</h3><p>{concept.description}</p></div>
                  <span className="loading-lab-style">{concept.style}</span>
                </div>
                <div className="loading-lab-canvas"><MapLoadingConceptScreen key={replays[concept.id] ?? 0} concept={concept.id} motion={mapMotion} /></div>
                <footer className="loading-lab-card-footer">
                  <span><span className="loading-lab-loop-dot" />Loop otomatis</span>
                  <div>
                    <button type="button" className="loading-lab-button" onClick={() => replay(concept.id)} aria-label={`Putar ulang ${concept.name}`}><RotateCcw size={14} aria-hidden="true" /><span>Putar ulang</span></button>
                    <button type="button" className="loading-lab-icon-button" onClick={() => expand({kind: 'map', id: concept.id})} aria-label={`Layar penuh ${concept.name}`} title="Layar penuh"><Expand size={16} aria-hidden="true" /></button>
                  </div>
                </footer>
              </article>)}
            </div>
          </section>
          <section className="loading-lab-section" id="ide-pembuka" aria-labelledby="home-concepts-heading">
            <div className="loading-lab-section-heading"><div><p className="loading-lab-eyebrow">03 / DALAM PANDANGAN</p><h2 id="home-concepts-heading">Kamera dan <em>kota.</em></h2></div><p>Empat konsep pembuka sebelumnya.<br />Dari sapuan kamera sampai fokus lensa.</p></div>
          <div className="loading-lab-grid">
            {loadingConcepts.map((concept, index) => (
              <article className="loading-lab-card" key={concept.id} aria-labelledby={`concept-${concept.id}`}>
                <div className="loading-lab-card-heading">
                  <span className="loading-lab-number">0{index + 1}</span>
                  <div><h3 id={`concept-${concept.id}`}>{concept.name}</h3><p>{concept.description}</p></div>
                  <span className="loading-lab-style">{concept.style}</span>
                </div>
                <div className="loading-lab-canvas"><HomeLoadingScreen key={replays[concept.id] ?? 0} concept={concept.id} /></div>
                <footer className="loading-lab-card-footer">
                  <span><span className="loading-lab-loop-dot" />Loop otomatis</span>
                  <div>
                    <button type="button" className="loading-lab-button" onClick={() => replay(concept.id)} aria-label={`Putar ulang ${concept.name}`}><RotateCcw size={14} aria-hidden="true" /><span>Putar ulang</span></button>
                    <button type="button" className="loading-lab-icon-button" onClick={() => expand({kind: 'home', id: concept.id})} aria-label={`Layar penuh ${concept.name}`} title="Layar penuh"><Expand size={16} aria-hidden="true" /></button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
          </section>
          <footer className="loading-lab-footer"><p>Gerak kecil, sebelum cerita kota dimulai.</p><span>PRATINJAU ANIMASI · BUKAN TAYANGAN CCTV</span></footer>
        </main>
        <dialog ref={dialogRef} className="loading-lab-dialog" aria-label="Pratinjau loading layar penuh" onClose={() => setExpanded(null)}>
          <div className="loading-lab-dialog-controls">
            <Link href={expanded?.kind==='weather'?'/cuaca':'/'} className="loading-lab-button" onClick={() => dialogRef.current?.close()}>{expanded?.kind==='weather'?'Buka cuaca':'Buka beranda'}<ArrowUpRight size={15} aria-hidden="true" /></Link>
            <div>
              <ThemeToggle />
              {expanded?.kind==='weather'&&<button type="button" className="loading-lab-button" onClick={()=>setWeatherPaused(value=>!value)}>{weatherPaused?<Play size={14}/>:<Pause size={14}/>} {weatherPaused?'Putar':'Jeda'}</button>}
              <button type="button" className="loading-lab-button" onClick={() => setExpandedReplay(value => value + 1)}><RotateCcw size={15} aria-hidden="true" />Putar ulang</button>
              <button type="button" className="loading-lab-icon-button" autoFocus onClick={() => dialogRef.current?.close()} aria-label="Tutup layar penuh"><X size={21} aria-hidden="true" /></button>
            </div>
          </div>
          {expanded?.kind === 'home' && <HomeLoadingScreen key={`${expanded.id}-${expandedReplay}`} concept={expanded.id} fullscreen />}
          {expanded?.kind === 'map' && <MapLoadingConceptScreen key={`${expanded.id}-${expandedReplay}`} concept={expanded.id} motion={mapMotion} fullscreen />}
          {expanded?.kind === 'weather' && <WeatherLoadingConceptScreen key={`${expanded.id}-${expandedReplay}`} concept={expanded.id} motion={weatherMotion} paused={weatherPaused} fullscreen />}
        </dialog>
      </div>
    </LazyMotion>
  );
}
