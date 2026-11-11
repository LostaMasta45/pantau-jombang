'use client';
import {m} from 'motion/react';
import './weather-loading-title.css';

export const ease = [.77, 0, .175, 1] as const;
export const easeOut = [.23, 1, .32, 1] as const;
export const origin = {transformBox:'fill-box', transformOrigin:'center'} as const;
export type ArtProps = {still:boolean};

export function WeatherLoadingTitle(){
  return <><span className="weather-title-green">Langit</span> dan <span className="weather-title-red">sudut kota.</span></>;
}

export function Cloud({x=0,y=0}:{x?:number;y?:number}) {
  return <g transform={`translate(${x} ${y})`}><path d="M29 62H104a23 23 0 0 0 1-46 34 34 0 0 0-61-2A24 24 0 1 0 29 62Z" fill="var(--surface)" stroke="var(--primary)" strokeWidth="1.8"/><path d="M53 15a33 33 0 0 1 48 10" stroke="var(--primary)" strokeOpacity=".14" strokeWidth="5" strokeLinecap="round"/></g>;
}

export function Sun({x,y,r=29,still}:{x:number;y:number;r?:number;still:boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r={r+14} fill="var(--weather-idea-gold)" opacity=".08"/>
    <m.g data-weather-motion="sun-rays" animate={{transform:still?'rotate(0deg)':['rotate(0deg)','rotate(360deg)']}} transition={{duration:still?0:24,repeat:still?0:Infinity,ease:'linear'}}>
      {Array.from({length:12},(_,i)=><path key={i} d={`M0 ${-r-6}v-5`} transform={`rotate(${i*30})`} stroke="var(--weather-idea-gold)" strokeWidth="2" strokeLinecap="round"/>)}
    </m.g>
    <circle r={r} fill="var(--weather-idea-gold)" opacity=".9"/>
    <circle r={r-7} fill="none" stroke="var(--surface)" strokeOpacity=".3"/>
  </g>;
}

export function Rain({x=0,y=0,still,count=5}:{x?:number;y?:number;still:boolean;count?:number}) {
  return <g transform={`translate(${x} ${y})`}>{Array.from({length:count},(_,i)=><m.g key={i} data-weather-motion="rain" style={{animationDelay:`${-i*.7}s`}} animate={{transform:still?'translate(0px, 12px)':['translate(0px, 0px)','translate(-9px, 34px)'],opacity:still?.45:[0,.85,.85,0]}} transition={{duration:still?0:1.8,delay:i*.16,repeat:still?0:Infinity,ease:'linear'}}><path d={`M${i*21} 0l-4 10`} stroke="var(--primary)" strokeWidth="2" strokeLinecap="round"/></m.g>)}</g>;
}

export function Ripple({x,y,delay=0,still}:{x:number;y:number;delay?:number;still:boolean}) {
  return <g transform={`translate(${x} ${y})`}><m.ellipse data-weather-motion="ripple" rx="20" ry="6" fill="none" stroke="var(--primary)" strokeWidth="1.2" style={{...origin,animationDelay:`${-delay}s`}} animate={{transform:still?'scale(.8)':['scale(.35)','scale(1.5)'],opacity:still?.2:[0,.4,0]}} transition={{duration:still?0:2.4,delay,repeat:still?0:Infinity,ease:easeOut}}/></g>;
}

/** Line study from the project's Ringin Contong photo: broad tank, open columns, curved rings. */
function RinginContongLineArt() {
  return <g data-weather-landmark="ringin-contong" fill="none" stroke="var(--primary)" strokeLinecap="round" strokeLinejoin="round">
    <g strokeWidth=".65" strokeOpacity=".18" strokeDasharray="2 4">
      <path d="M180 116v111M145 124h70M145 157h70M149 194h62M150 119v108m60-108v108"/>
    </g>
    <g strokeWidth="1.45">
      <ellipse cx="180" cy="127" rx="28" ry="4"/>
      <path d="m153 128 2 25q25 7 50 0l2-25M155 151q25 7 50 0"/>
      <path d="M160 130v24m10-23v25m20-25v25m10-26v24" strokeOpacity=".65"/>
      <path d="M160 156v58m9-56v56m22-56v56m9-58v58"/>
      <path d="M160 173q20 6 40 0m-40 3q20 6 40 0M160 192q20 6 40 0m-40 3q20 6 40 0M158 212q22 6 44 0"/>
      <path d="M155 214h50v4h-50zm-4 4h58l3 4h-64z"/>
      <path d="M177 214v-10h7v10M178 123v-5m4 5v-5" strokeWidth="1"/>
    </g>
    <g strokeWidth=".7" strokeOpacity=".35">
      <path d="M174 159h12m-11 3h10m-11 3h12m-11 3h10m-11 12h12m-11 3h10m-11 3h12m-11 13h10"/>
      <path d="M174 171v-13m12 13v-13m-12 30v-10m12 10v-10"/>
    </g>
    <g strokeWidth=".65" strokeOpacity=".28"><path d="M144 124v5m0 23v5m72-33v5m0 23v5M146 225h8m52 0h8"/><circle cx="180" cy="225" r="1.5"/></g>
  </g>;
}

function CityLineArt() {
  return <g data-weather-city="jombang" fill="none" stroke="var(--primary)" strokeLinecap="round" strokeLinejoin="round">
    <g strokeWidth="1" strokeOpacity=".24">
      <path d="M43 218v-25h27v25m-32-25 18-12 19 12M76 218v-44h25v44m-29-44h33M107 218v-31h27v31m-31-31 18-11 17 11M226 218v-27h27v27m-31-27 18-13 17 13M263 218v-47h24v47m-28-47h32M294 218v-24h23v24m-27-24 16-10 15 10"/>
      <path d="M49 200h6m6 0h4m-16 7h6m6 0h4M82 181h5m6 0h3m-14 9h5m6 0h3m-14 9h5m6 0h3M114 194h5m7 0h3M233 199h5m7 0h3M269 180h4m6 0h3m-13 9h4m6 0h3m-13 9h4m6 0h3M299 202h5m6 0h3" strokeWidth=".75"/>
    </g>
    <g strokeWidth="1" strokeOpacity=".4">
      <path d="M136 218v-17m-7 3c-7-5-3-13 2-14-2-9 11-13 15-5 7-2 12 9 5 13 3 8-9 12-15 6ZM219 219v-15m-6 2c-7-4-3-12 2-13-1-8 10-10 13-3 8 0 9 11 3 13 1 6-7 9-12 3Z"/>
      <path d="M35 222h110m70 0h110M60 228h58m127 0h55" strokeOpacity=".45"/>
    </g>
  </g>;
}

export function WeatherSkyArt({still}:ArtProps) {
  return <svg viewBox="0 0 360 256" fill="none" data-weather-scene="sky-city">
    <circle cx="180" cy="95" r="74" stroke="var(--primary)" strokeOpacity=".08" strokeDasharray="2 8"/>
    <path d="M51 161h30m203-22h23M58 166h13m220-22h24" stroke="var(--primary)" strokeOpacity=".12" strokeLinecap="round"/>
    <CityLineArt/>
    <RinginContongLineArt/>
    <m.g data-weather-motion="sun" animate={{transform:still?'translate(0px, 0px)':['translate(-6px, 4px)','translate(6px, -4px)','translate(-6px, 4px)']}} transition={{duration:still?0:6,repeat:still?0:Infinity,ease}}><Sun x={143} y={61} r={28} still={still}/></m.g>
    <m.g data-weather-motion="cloud" animate={{transform:still?'translate(0px, 0px)':['translate(-10px, 0px)','translate(10px, -5px)','translate(-10px, 0px)']}} transition={{duration:still?0:4.8,repeat:still?0:Infinity,ease}}><Cloud x={129} y={57}/></m.g>
    <Rain x={116} y={128} still={still} count={2}/><Rain x={223} y={126} still={still} count={2}/>
    <Ripple x={111} y={229} still={still}/><Ripple x={248} y={230} delay={.8} still={still}/>
    <g className="weather-idea-svg-label"><text x="43" y="53">LANGIT BERGERAK.</text><text x="180" y="247" textAnchor="middle">RINGIN CONTONG / JOMBANG</text></g>
  </svg>;
}

