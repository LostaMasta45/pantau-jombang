'use client';

import {useRef} from 'react';
import {m, MotionConfig, useInView} from 'motion/react';
import {BrandLogo} from '@/components/brand-logo';
import type {MapLoadingMotion} from '@/components/map-loading-concepts';
import {WeatherSkyArt as SkyArt,Cloud,Sun,Rain,Ripple,ease,easeOut,origin,type ArtProps,WeatherLoadingTitle} from './weather-loading-art';
import './weather-loading-concepts.css';

export const weatherLoadingConcepts = [
  {id:'sky', name:'Langit berganti', description:'Awan dan matahari di atas kota, dengan Ringin Contong dalam konstruksi garis.', style:'SKY & CITY / V.02', headline:'Langit dan sudut kota.', status:'Menyiapkan cuaca sekitarmu'},
  {id:'drizzle', name:'Rintik di kota', description:'Gerimis menyapa Ringin Contong dan meninggalkan riak kecil.', style:'JOMBANG IN THE RAIN', headline:'Satu kota, banyak suasana.', status:'Menghubungkan langit dan kota'},
  {id:'rainmap', name:'Peta yang bernapas', description:'Lapisan hujan melintasi peta, titik kota menyala bergantian.', style:'WEATHER MAP', headline:'Melihat hujan dari dekat.', status:'Menyusun lapisan cuaca'},
  {id:'wind', name:'Jejak angin', description:'Arus angin melintasi awan dengan matahari yang terus berputar.', style:'WIND STUDY', headline:'Mengikuti arah hari ini.', status:'Menyatukan tanda-tanda cuaca'},
] as const;

export type WeatherLoadingConcept = typeof weatherLoadingConcepts[number]['id'];
function DrizzleArt({still}:ArtProps) {
  return <svg viewBox="0 0 360 240" fill="none">
    <ellipse cx="181" cy="201" rx="128" ry="21" fill="var(--primary)" opacity=".045"/>
    <path d="M43 194h274M60 179v-25h27v25m178 0v-35h28v35M88 186v-57h35v57m113 0v-64h20v64" stroke="var(--primary)" strokeOpacity=".16" strokeWidth="1.4"/>
    <g stroke="var(--primary)" strokeWidth="1.7" strokeLinejoin="round"><path d="M157 193h48v-10h-48zm10-10h28l-3-57h-22z" fill="var(--surface)"/><path d="M164 126h34v-8h-34zm2-8h30l-6-12h-18zM176 106V93h10v13m-5-13v-8"/><path d="M174 133h14v20h-14zM175 182v-18h12v18" strokeOpacity=".5"/><path d="m158 183-9 10m55-10 9 10"/></g>
    <m.g data-weather-motion="cloud" animate={{transform:still?'translate(0px, 0px)':['translate(-9px, 0px)','translate(9px, -3px)','translate(-9px, 0px)']}} transition={{duration:still?0:6,repeat:still?0:Infinity,ease}}><Cloud x={121} y={17}/></m.g>
    <Rain x={109} y={91} still={still} count={8}/>
    <Ripple x={112} y={204} still={still}/><Ripple x={248} y={199} delay={.8} still={still}/><Ripple x={185} y={217} delay={1.6} still={still}/>
    <g className="weather-idea-svg-label"><text x="38" y="77">RINTIK KECIL.</text><text x="226" y="225">KOTA YANG SAMA.</text></g>
  </svg>;
}

function RainmapArt({still}:ArtProps) {
  return <svg viewBox="0 0 360 240" fill="none">
    <g transform="translate(49 51)">
      <path d="m0 42 127-39 135 41v111l-135 39L0 151Z" fill="var(--primary)" opacity=".05"/>
      <path d="m0 25 127-39L262 27v111l-135 39L0 134Z" fill="var(--surface)" stroke="var(--primary)" strokeOpacity=".2"/>
      <path d="M42 12v133m85-159v191m90-164v138M0 63l127 39 135-39M0 106l127 38 135-38" stroke="var(--primary)" strokeOpacity=".08"/>
      <path d="m0 87 69-20 60 29 51-15 82 24M84-1l-8 57 54 41-10 76" stroke="var(--primary)" strokeOpacity=".2" strokeWidth="3"/>
      <m.g data-weather-motion="rain-front" animate={{transform:still?'translate(0px, 0px)':['translate(-16px, 3px)','translate(20px, -5px)','translate(-16px, 3px)'],opacity:still?.35:[.2,.65,.2]}} transition={{duration:still?0:6,repeat:still?0:Infinity,ease}}><path d="M55 39c16-30 55-19 69-5s50-6 67 20-15 50-47 40-44 28-73 4-35-30-16-59Z" fill="var(--primary)" opacity=".17"/><path d="M81 51c15-21 42-7 55 0s33-6 38 15-24 20-40 16-28 19-45 2-18-18-8-33Z" fill="var(--primary)" opacity=".25"/></m.g>
      {[{x:65,y:107},{x:129,y:55},{x:208,y:114}].map((p,i)=><g key={i} transform={`translate(${p.x} ${p.y})`}><m.circle r="15" fill="none" stroke="var(--primary)" style={origin} animate={{transform:still?'scale(.8)':['scale(.5)','scale(1.6)'],opacity:still?.2:[0,.35,0]}} transition={{duration:still?0:2.4,delay:i*.6,repeat:still?0:Infinity,ease:easeOut}}/><circle r="4" fill="var(--primary)" stroke="var(--surface)" strokeWidth="2"/></g>)}
    </g>
    <m.g animate={{transform:still?'translate(0px, 0px)':['translate(-5px, 0px)','translate(5px, -4px)','translate(-5px, 0px)']}} transition={{duration:still?0:4.8,repeat:still?0:Infinity,ease}}><g transform="translate(211 16) scale(.65)"><Cloud/></g></m.g>
    <g className="weather-idea-svg-label"><text x="43" y="33">LAPIS DEMI LAPIS.</text><text x="230" y="221">JOMBANG / CUACA</text></g>
  </svg>;
}

function WindArt({still}:ArtProps) {
  return <svg viewBox="0 0 360 240" fill="none">
    <circle cx="180" cy="119" r="88" stroke="var(--primary)" strokeOpacity=".08"/>
    <circle cx="180" cy="119" r="65" stroke="var(--primary)" strokeOpacity=".08" strokeDasharray="2 7"/>
    <Sun x={202} y={87} r={28} still={still}/>
    <m.g data-weather-motion="cloud" animate={{transform:still?'translate(0px, 0px)':['translate(-8px, 0px)','translate(8px, -4px)','translate(-8px, 0px)']}} transition={{duration:still?0:4.8,repeat:still?0:Infinity,ease}}><g transform="translate(91 100) scale(.85)"><Cloud/></g></m.g>
    {[0,1,2].map(i=><m.g key={i} data-weather-motion="wind" animate={{transform:still?'translate(0px, 0px)':['translate(-18px, 0px)','translate(26px, 0px)'],opacity:still?.45:[0,.8,.8,0]}} transition={{duration:still?0:2.4,delay:i*.35,repeat:still?0:Infinity,ease:'linear'}}><path d={`M${139+i*13} ${155+i*14}h${82-i*13}c24 0 24-21 9-21-9 0-10 9-5 12`} stroke="var(--primary)" strokeWidth="1.8" strokeLinecap="round"/></m.g>)}
    <m.g style={origin} animate={{transform:still?'rotate(0deg)':['rotate(0deg)','rotate(360deg)']}} transition={{duration:still?0:18,repeat:still?0:Infinity,ease:'linear'}}><circle cx="180" cy="31" r="4" fill="var(--weather-idea-gold)"/><circle cx="180" cy="207" r="3" fill="var(--primary)" opacity=".5"/></m.g>
    <g className="weather-idea-svg-label"><text x="46" y="61">ADA ANGIN.</text><text x="236" y="217">ADA CERITA.</text></g>
  </svg>;
}

const arts = {sky:SkyArt,drizzle:DrizzleArt,rainmap:RainmapArt,wind:WindArt};

export function WeatherLoadingConceptScreen({concept,fullscreen=false,motion='full',paused=false}:{concept:WeatherLoadingConcept;fullscreen?:boolean;motion?:MapLoadingMotion;paused?:boolean}) {
  const host=useRef<HTMLElement>(null);
  const inView=useInView(host,{margin:'120px'});
  const info=weatherLoadingConcepts.find(item=>item.id===concept)!;
  const Art=arts[concept],still=paused||motion==='reduced'||!inView;
  // Full movement is explicitly requested in this lab; live weather keeps its OS preference.
  return <MotionConfig reducedMotion="never"><section ref={host} className={`weather-idea-screen${fullscreen?' weather-idea-fullscreen':''}`} data-motion={motion} data-paused={paused} aria-label={`Ide loading cuaca: ${info.name}`}>
    <div className="weather-idea-grid" aria-hidden="true"/>
    <div className="weather-idea-top"><BrandLogo size="compact" noTagline/><span>LANGIT / PRATINJAU</span></div>
    <div className="weather-idea-content"><div className="weather-idea-art" aria-hidden="true"><Art still={still}/></div><div className="weather-idea-copy"><span>CUACA DI SEKITARMU</span><h3>{concept==='sky'?<WeatherLoadingTitle/>:info.headline}</h3><p>Langit boleh berubah. Kita tetap terhubung.</p></div></div>
    <div className="weather-idea-bottom"><span><m.i animate={{opacity:paused||!inView?.5:[.3,1,.3]}} transition={{duration:paused||!inView?0:2.4,repeat:paused||!inView?0:Infinity,ease}}/>{info.status}</span><span>JOMBANG, JAWA TIMUR</span></div>
    <div className="weather-idea-track" aria-hidden="true"><m.span data-weather-motion="progress" animate={{transform:still?'translateX(100%)':['translateX(-100%)','translateX(400%)']}} transition={{duration:still?0:4.8,repeat:still?0:Infinity,ease}}/></div>
  </section></MotionConfig>;
}
