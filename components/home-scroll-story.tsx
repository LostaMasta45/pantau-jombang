'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowDown,ArrowUpRight,Pause,Play} from 'lucide-react';

const clamp=(value:number)=>Math.max(0,Math.min(1,value));
export function HomeScrollStory({children}:{children:ReactNode}){
  const section=useRef<HTMLElement>(null);const viewport=useRef<HTMLDivElement>(null);const stage=useRef<HTMLDivElement>(null);const portrait=useRef<HTMLElement>(null);const aerial=useRef<HTMLElement>(null);const street=useRef<HTMLElement>(null);const copy=useRef<HTMLDivElement>(null);const film=useRef<HTMLVideoElement>(null);const fill=useRef<HTMLSpanElement>(null);const range=useRef<HTMLInputElement>(null);const chapter=useRef<HTMLSpanElement>(null);
  const [loadFilm,setLoadFilm]=useState(false);const [filmReady,setFilmReady]=useState(false);const [filmFailed,setFilmFailed]=useState(false);
  const [motionChoice,setMotionChoice]=useState<'system'|'on'|'off'>('system');const [motionEnabled,setMotionEnabled]=useState(false);
  const wantedTime=useRef(0);const geometry=useRef({start:0,travel:1});
  const seekRef=useRef(()=>{});
  useEffect(()=>{try{const saved=localStorage.getItem('pantau-jombang:story-motion:v1');if(saved==='on'||saved==='off')setMotionChoice(saved);}catch{}},[]);
  useEffect(()=>{
    const root=section.current,sticky=viewport.current;if(!root||!sticky)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const isReduced=()=>motionChoice==='off'||motionChoice==='system'&&reduced.matches;
    let raf=0;let observed=false;let lastChapter=-1;let requested=false;let small=false;
    const seek=()=>{const video=film.current;if(!video||video.seeking||video.readyState<1||!Number.isFinite(video.duration))return;const target=Math.min(video.duration-.05,wantedTime.current*video.duration);if(Math.abs(video.currentTime-target)>.075)video.currentTime=Math.max(0,target);};
    seekRef.current=seek;
    const render=()=>{
      raf=0;if(isReduced())return;
      const {start,travel}=geometry.current;const p=clamp((window.scrollY-start)/travel);const focus=Math.sin(Math.PI*clamp(p/0.85));
      root.dataset.progress=p.toFixed(3);
      if(portrait.current){portrait.current.style.transform=`translate3d(${-74-p*80}%,${-48-p*18}%,0) rotateY(${-8-p*8}deg) rotate(${-9-p*15}deg) scale(${1-p*.2})`;portrait.current.style.opacity=String(1-clamp((p-.14)/.36)*.9);}
      if(aerial.current){aerial.current.style.transform=`translate3d(${-13-p*40}%,${-49-p*5}%,0) rotateY(${12*(1-p)}deg) rotate(${9-12*p}deg) scale(${.85+focus*.22})`;aerial.current.style.opacity=String(1-clamp((p-.7)/.3)*.55);}
      if(street.current){street.current.style.transform=`translate3d(${12-p*62}%,${12-p*64}%,0) rotateY(${-14*(1-p)}deg) rotate(${13*(1-p)}deg) scale(${.66+p*.4})`;street.current.style.opacity=String(.78+p*.22);}
      if(copy.current)copy.current.style.transform=`translate3d(0,${-p*(small?12:32)}px,0)`;
      if(fill.current)fill.current.style.transform=`scaleX(${p})`;
      if(range.current&&document.activeElement!==range.current)range.current.value=String(Math.round(p*100));
      const nextChapter=p<.28?0:p<.67?1:2;
      if(nextChapter!==lastChapter){lastChapter=nextChapter;root.dataset.chapter=String(nextChapter);if(chapter.current)chapter.current.textContent=['01 / DARI DEKAT','02 / DARI ATAS','03 / DARI JALAN'][nextChapter];}
      wantedTime.current=clamp((p-.08)/.72);seek();
      if(observed&&p>.025&&!requested&&!document.hidden){requested=true;setLoadFilm(true);}
    };
    const request=()=>{if(!raf)raf=requestAnimationFrame(render);};
    const measure=()=>{small=window.matchMedia('(max-width: 760px)').matches;const pinned=getComputedStyle(sticky).position==='sticky';geometry.current={start:root.getBoundingClientRect().top+window.scrollY,travel:Math.max(1,pinned?root.offsetHeight-sticky.offsetHeight:root.offsetHeight*.75)};request();};
    const preferences=()=>{const disabled=isReduced();root.dataset.motion=disabled?'reduced':'scroll';setMotionEnabled(!disabled);if(disabled){for(const ref of [portrait,aerial,street,copy])if(ref.current){ref.current.style.transform='';ref.current.style.opacity='';}film.current?.pause();}measure();};
    const observer=new IntersectionObserver(([entry])=>{observed=entry.isIntersecting;if(observed)request();else if(raf){cancelAnimationFrame(raf);raf=0;}},{rootMargin:'100px'});observer.observe(root);
    const resize=new ResizeObserver(measure);resize.observe(sticky);
    const onScroll=()=>{if(observed)request();};
    window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',measure,{passive:true});reduced.addEventListener('change',preferences);preferences();
    return()=>{cancelAnimationFrame(raf);observer.disconnect();resize.disconnect();window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',measure);reduced.removeEventListener('change',preferences);seekRef.current=()=>{};};
  },[motionChoice]);
  return <section ref={section} className="city-scroll-story" aria-labelledby="hero-title" data-chapter="0" data-motion="system" data-motion-choice={motionChoice}>
    <div className="city-scroll-viewport" ref={viewport}>
      <div className="city-story-tools"><span>RINGIN CONTONG / SCROLL STORY</span><button type="button" className="city-motion-toggle" aria-pressed={motionEnabled} onClick={()=>{const next=motionEnabled?'off':'on';try{localStorage.setItem('pantau-jombang:story-motion:v1',next);}catch{}setMotionChoice(next);if(section.current&&window.scrollY>section.current.offsetTop)window.scrollTo({top:section.current.offsetTop,behavior:'auto'});}}>{motionEnabled?<Pause size={12}/>:<Play size={12}/>} {motionEnabled?'Motion aktif':'Aktifkan motion'}</button></div>
      <div className="city-scroll-copy" ref={copy}>{children}<a className="city-skip" href="#pilihan">Langsung ke pilihan kamera<ArrowUpRight size={13}/></a></div>
      <div className="city-scroll-stage" ref={stage} aria-label="Tiga sudut pandang Ringin Contong">
        <div className="city-orbit city-orbit-one" aria-hidden="true"/><div className="city-orbit city-orbit-two" aria-hidden="true"/>
        <span className="city-stage-word" aria-hidden="true">JOMBANG</span>
        <figure className="city-card city-card-portrait" ref={portrait}>
          <div className="city-card-image"><Image src="/photos/ringin-owner-portrait.jpg" alt="Menara Ringin Contong dilihat dari dekat, dengan tiang merah dan bagian atas hijau" fill sizes="(max-width: 760px) 48vw, 26vw" quality={60} preload/></div>
          <figcaption><span>01 — DARI DEKAT</span><strong>Ikon yang kita kenal.</strong></figcaption>
        </figure>
        <figure className="city-card city-card-aerial" ref={aerial}>
          <div className="city-card-image"><img src="/media/ringin-contong-poster.webp" alt="Foto aerial Ringin Contong sebagai poster video dokumentasi" width={480} height={856}/><video ref={film} src={loadFilm?'/media/ringin-contong-hero.mp4':undefined} muted playsInline preload={loadFilm?'auto':'none'} aria-label="Video aerial Ringin Contong yang mengikuti posisi scroll" className={filmReady?'is-ready':''} onLoadedData={()=>{setFilmReady(true);seekRef.current();}} onSeeked={()=>seekRef.current()} onError={()=>setFilmFailed(true)}/><span className="city-aerial-badge">{filmFailed?'FOTO DOKUMENTASI':'VIDEO MENGIKUTI SCROLL'}</span></div>
          <figcaption><span>02 — DARI ATAS</span><strong>Kota dalam satu pandang.</strong></figcaption>
        </figure>
        <figure className="city-card city-card-street" ref={street}>
          <div className="city-card-image"><Image src="/photos/ringin-owner-street.jpg" alt="Ringin Contong dan aktivitas pengendara di jalan sekitar menara" fill sizes="(max-width: 760px) 72vw, 40vw" quality={60}/></div>
          <figcaption><span>03 — DARI JALAN</span><strong>Dekat dengan keseharian.</strong><Link href="/pantau?camera=170" prefetch={false} aria-label="Lihat CCTV live Ringin Contong"><ArrowUpRight size={20}/></Link></figcaption>
        </figure>
      </div>
      <div className="city-scroll-guide"><span className="city-scroll-prompt"><ArrowDown size={15}/>Gulir untuk menjelajah</span><span ref={chapter} className="city-chapter" aria-live="off">01 / DARI DEKAT</span><div className="city-progress" aria-hidden="true"><span ref={fill}/></div><label className="city-range-label"><span className="sr-only">Posisi cerita Ringin Contong</span><input ref={range} type="range" min="0" max="100" defaultValue="0" aria-label="Posisi cerita Ringin Contong" onChange={event=>window.scrollTo({top:geometry.current.start+Number(event.target.value)/100*geometry.current.travel,behavior:'auto'})}/></label><span className="city-documentation">Foto & video dokumentasi</span></div>
    </div>
  </section>;
}
