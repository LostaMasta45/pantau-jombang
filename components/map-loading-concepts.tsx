'use client';

import {MapPin, Navigation2} from 'lucide-react';
import type {CSSProperties} from 'react';
import './home-loading-screen.css';
import './map-loading-concepts.css';

export const mapLoadingConcepts = [
  {id: 'tiles', name: 'Kota tersusun', description: 'Potongan peta datang, lalu menyatu menjadi kota.', style: 'MAP TILES', headline: 'Sedikit demi sedikit, kotamu.', status: 'Menyusun peta Jombang'},
  {id: 'route', name: 'Jalan menuju rumah', description: 'Satu penanda mengikuti belokan sampai tujuan.', style: 'ROUTE', headline: 'Setiap jalan, punya tujuan.', status: 'Menelusuri jalan kota'},
  {id: 'fold', name: 'Buka kotamu', description: 'Tiga lipatan perlahan membuka satu pandangan.', style: 'FOLDED MAP', headline: 'Kotamu, terbuka kembali.', status: 'Membuka lembar peta'},
  {id: 'locate', name: 'Temukan titikmu', description: 'Pencari bergeser, titik lokasi mulai bermunculan.', style: 'LOCATION', headline: 'Mulai dari tempatmu.', status: 'Menemukan sudut terdekat'},
] as const;

export type MapLoadingConcept = typeof mapLoadingConcepts[number]['id'];
export type MapLoadingMotion = 'full' | 'reduced';

function motionDelay(seconds: number): CSSProperties {
  return {'--map-idea-delay': `${seconds}s`} as CSSProperties;
}

/** Decorative street plan, shared across crops so every tile really connects. */
function StreetPlan() {
  return <>
    <rect width="300" height="240" fill="var(--map-idea-paper)" />
    <g fill="var(--map-idea-block)">
      <rect x="12" y="13" width="58" height="44" rx="7" /><rect x="106" y="13" width="43" height="44" rx="7" />
      <rect x="186" y="14" width="43" height="44" rx="7" /><rect x="247" y="14" width="40" height="44" rx="7" />
      <rect x="13" y="100" width="57" height="54" rx="7" /><rect x="105" y="100" width="43" height="26" rx="6" />
      <rect x="187" y="100" width="46" height="26" rx="6" /><rect x="251" y="101" width="35" height="53" rx="7" />
      <rect x="14" y="205" width="55" height="23" rx="6" /><rect x="106" y="165" width="43" height="62" rx="7" />
      <rect x="187" y="164" width="45" height="64" rx="7" /><rect x="251" y="204" width="35" height="24" rx="6" />
    </g>
    <path d="M-12 79h324M88-10v260m80-260v260M-12 180H88v-36h224M241-10v260" stroke="var(--map-idea-road)" strokeWidth="12" fill="none" strokeLinejoin="round" />
    <path d="M-12 79h324M88-10v260m80-260v260M-12 180H88v-36h224M241-10v260" stroke="var(--border)" strokeWidth="1" fill="none" strokeDasharray="3 6" />
    <path d="M-18 216c53-19 38-42 85-28s43 61 100 40 60-47 156-12" stroke="var(--primary)" strokeWidth="7" opacity=".14" fill="none" />
    <g fill="var(--primary)" opacity=".28"><circle cx="39" cy="38" r="7" /><circle cx="125" cy="113" r="6" /><circle cx="211" cy="193" r="8" /><circle cx="267" cy="128" r="6" /></g>
  </>;
}

function MapPlate() {
  return <svg className="map-idea-streets" viewBox="0 0 300 240" fill="none"><StreetPlan /></svg>;
}

function TileMotion() {
  return <div className="map-idea-art map-idea-tiles">
    <div className="map-idea-tile-grid">{Array.from({length: 9}, (_, index) => <div className="map-idea-tile" data-map-motion key={index} style={motionDelay(index * .1)}>
      <svg viewBox={`${index % 3 * 100} ${Math.floor(index / 3) * 80} 100 80`} preserveAspectRatio="none" fill="none"><StreetPlan /></svg>
    </div>)}</div>
    <div className="map-idea-tile-pin" data-map-motion><MapPin size={30} fill="var(--theme-secondary)" stroke="var(--surface)" strokeWidth={1.5} /></div>
    <span className="map-idea-caption">JOMBANG / SETIAP SUDUT TERHUBUNG</span>
  </div>;
}

const routePath = 'M28 180H88V144H168V79H264';

export function MapRouteLoadingArt() {
  return <div className="map-idea-art map-idea-route">
    <div className="map-idea-plate"><MapPlate />
      <svg className="map-idea-route-line" viewBox="0 0 300 240" fill="none"><path d={routePath} stroke="var(--surface)" strokeWidth="10" strokeLinejoin="round" /><path d={routePath} stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="28" cy="180" r="5" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2" /></svg>
      <div className="map-idea-route-traveler" data-map-motion><span><Navigation2 size={12} fill="currentColor" /></span></div>
      <div className="map-idea-destination"><MapPin size={27} fill="var(--theme-secondary)" stroke="var(--surface)" strokeWidth={1.5} /></div>
      <span className="map-idea-route-label">TUJUANMU</span>
    </div>
    <span className="map-idea-caption">DARI SINI, MENUJU SANA</span>
  </div>;
}

function FoldMotion() {
  return <div className="map-idea-art map-idea-fold">
    <div className="map-idea-fold-sheet">{[0, 1, 2].map(index => <div className={`map-idea-fold-panel map-idea-fold-panel-${index}`} data-map-motion={index !== 1 || undefined} key={index}>
      <svg viewBox={`${index * 100} 0 100 240`} preserveAspectRatio="none" fill="none"><StreetPlan /></svg>
      {index === 1 && <span className="map-idea-fold-pin" data-map-motion><MapPin size={29} fill="var(--theme-secondary)" stroke="var(--surface)" strokeWidth={1.5} /></span>}
    </div>)}</div>
    <span className="map-idea-caption">SATU LEMBAR / BANYAK CERITA</span>
  </div>;
}

const locations = [{left: '22%', top: '24%'}, {left: '77%', top: '23%'}, {left: '25%', top: '75%'}, {left: '80%', top: '76%'}];

function LocateMotion() {
  return <div className="map-idea-art map-idea-locate">
    <div className="map-idea-plate"><MapPlate />
      {locations.map((point, index) => <div className="map-idea-location-pin" data-map-motion key={index} style={{...point, ...motionDelay(index * .35)}}><MapPin size={23} fill="var(--primary)" stroke="var(--surface)" strokeWidth={1.5} /></div>)}
      <div className="map-idea-my-location"><span data-map-motion /><i data-map-motion /><b /></div>
      <div className="map-idea-locator" data-map-motion><i /><i /><i /><i /></div>
      <span className="map-idea-location-label">KAMU DI SINI</span>
    </div>
    <span className="map-idea-caption">JOMBANG / LEBIH DEKAT DENGANMU</span>
  </div>;
}

const mapAnimations = {tiles: TileMotion, route: MapRouteLoadingArt, fold: FoldMotion, locate: LocateMotion};

export function MapLoadingConceptScreen({concept, fullscreen = false, motion = 'reduced'}: {concept: MapLoadingConcept; fullscreen?: boolean; motion?: MapLoadingMotion}) {
  const info = mapLoadingConcepts.find(item => item.id === concept)!;
  const Animation = mapAnimations[concept];

  return <section className={`home-loader map-idea-screen${fullscreen ? ' home-loader-fullscreen' : ''}`} data-motion={motion} aria-label={`Ide loading peta: ${info.name}`}>
    <div className="home-loader-grid" aria-hidden="true" />
    <div className="home-loader-top"><span>PANTAU<span className="home-loader-brand-dot">.</span><small>JOMBANG</small></span><span className="home-loader-preview-label">PETA / PRATINJAU</span></div>
    <div className="home-loader-content">
      <div className="home-loader-art" aria-hidden="true"><Animation /></div>
      <div className="home-loader-copy"><h3>{info.headline}</h3><p>Kotamu, satu pandangan lebih dekat.</p></div>
    </div>
    <div className="home-loader-bottom" aria-hidden="true">
      <div className="home-loader-status"><span>{info.status}<span className="map-idea-status-dots">{[0, 1, 2].map(index => <span data-map-motion key={index} style={motionDelay(index * .3)}>.</span>)}</span></span><span>MOHON TUNGGU</span></div>
      <div className="home-loader-track"><div className="map-idea-progress" data-map-motion /></div>
    </div>
  </section>;
}
