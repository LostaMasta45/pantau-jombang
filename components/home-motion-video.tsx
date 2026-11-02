'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,MoveHorizontal,Pause,Play,RotateCcw} from 'lucide-react';
import Link from 'next/link';
import {Button} from '@/components/ui/button';

const VIDEO='/media/ringin-contong-hero.mp4';
const POSTER='/media/ringin-contong-poster.webp';
const time=(value:number)=>`${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;

export function HomeMotionVideo(){
  const video=useRef<HTMLVideoElement>(null);const frame=useRef<HTMLDivElement>(null);const figure=useRef<HTMLElement>(null);
  const [activated,setActivated]=useState(false);const [ready,setReady]=useState(false);const [playing,setPlaying]=useState(false);const [exploring,setExploring]=useState(false);const [failed,setFailed]=useState(false);const [duration,setDuration]=useState(0);const [position,setPosition]=useState(0);
  const isVisible=useRef(false);const manuallyPaused=useRef(false);const canAutoPlay=useRef(false);const scrub=useRef(false);const fineMotion=useRef(false);const targetTime=useRef(0);const raf=useRef(0);const bounds=useRef<DOMRect|null>(null);
  const reconcile=useCallback(()=>{
    const element=video.current;if(!element||!element.getAttribute('src'))return;
    if(isVisible.current&&!document.hidden&&!manuallyPaused.current&&!scrub.current&&canAutoPlay.current){void element.play().catch(()=>setPlaying(false));}else element.pause();
  },[]);
  const seek=useCallback(()=>{
    const element=video.current;if(!element||element.readyState<1||element.seeking||!Number.isFinite(element.duration))return;
    const next=Math.min(Math.max(0,element.duration-.05),Math.max(0,targetTime.current));
    if(Math.abs(element.currentTime-next)>.06)element.currentTime=next;
  },[]);
  useEffect(()=>{
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');const pointer=window.matchMedia('(hover: hover) and (pointer: fine)');
    const connection=(navigator as Navigator&{connection?:{saveData?:boolean}}).connection;
    let idle:number|undefined;let timer:ReturnType<typeof setTimeout>|undefined;
    function preferences(){fineMotion.current=pointer.matches&&!reduced.matches;canAutoPlay.current=!reduced.matches&&!connection?.saveData;if(reduced.matches&&frame.current)frame.current.style.transform='';reconcile();}
    preferences();reduced.addEventListener('change',preferences);pointer.addEventListener('change',preferences);
    const observer=new IntersectionObserver(([entry])=>{
      isVisible.current=entry.isIntersecting&&entry.intersectionRatio>=.2;
      if(isVisible.current&&canAutoPlay.current){const activate=()=>{if(isVisible.current&&canAutoPlay.current)setActivated(true);};if('requestIdleCallback' in window)idle=window.requestIdleCallback(activate,{timeout:1200});else timer=setTimeout(activate,250);}
      else{if(idle!==undefined)window.cancelIdleCallback(idle);clearTimeout(timer);}
      reconcile();
    },{threshold:.2});
    if(figure.current)observer.observe(figure.current);
    document.addEventListener('visibilitychange',reconcile);
    return()=>{observer.disconnect();reduced.removeEventListener('change',preferences);pointer.removeEventListener('change',preferences);document.removeEventListener('visibilitychange',reconcile);if(idle!==undefined)window.cancelIdleCallback(idle);clearTimeout(timer);cancelAnimationFrame(raf.current);};
  },[reconcile]);
  useEffect(()=>{if(activated)reconcile();},[activated,reconcile]);
  function playPause(){
    const element=video.current;if(!element)return;
    if(!activated||element.paused){scrub.current=false;setExploring(false);manuallyPaused.current=false;canAutoPlay.current=true;setActivated(true);reconcile();}
    else{manuallyPaused.current=true;element.pause();}
  }
  function explore(){
    const next=!scrub.current;scrub.current=next;setExploring(next);setActivated(true);manuallyPaused.current=next;
    if(next)video.current?.pause();else{canAutoPlay.current=true;reconcile();}
  }
  function scrubTo(value:number){scrub.current=true;setExploring(true);manuallyPaused.current=true;video.current?.pause();targetTime.current=value;setPosition(value);seek();}
  return <figure className="hero-motion" ref={figure} aria-label="Video dokumentasi Ringin Contong interaktif">
    <div className="motion-side-note" aria-hidden="true"><span>JOMBANG, DARI SUDUT BERBEDA</span><span>01 — CITY IN MOTION</span></div>
    <div className="motion-frame" ref={frame} data-ready={ready} data-exploring={exploring}
      onPointerEnter={()=>{bounds.current=frame.current?.getBoundingClientRect()||null;}}
      onPointerMove={event=>{
        if(event.pointerType!=='mouse'||!fineMotion.current||!bounds.current)return;
        const rect=bounds.current;const x=Math.min(1,Math.max(0,(event.clientX-rect.left)/rect.width));const y=Math.min(1,Math.max(0,(event.clientY-rect.top)/rect.height));
        cancelAnimationFrame(raf.current);raf.current=requestAnimationFrame(()=>{if(frame.current)frame.current.style.transform=`perspective(1100px) rotateX(${(0.5-y)*6}deg) rotateY(${(x-0.5)*8}deg)`;if(scrub.current&&video.current?.duration){targetTime.current=x*video.current.duration;seek();}});
      }}
      onPointerLeave={()=>{cancelAnimationFrame(raf.current);bounds.current=null;if(frame.current)frame.current.style.transform='';}}>
      <div className="motion-film">
        <img className="motion-poster" src={POSTER} width={480} height={856} alt="Pemandangan aerial Menara Ringin Contong dengan aksen hijau dan merah" fetchPriority="high"/>
        <video ref={video} src={activated?VIDEO:undefined} poster={POSTER} muted playsInline loop preload={activated?'auto':'none'} aria-describedby="motion-video-description"
          onLoadedMetadata={event=>setDuration(event.currentTarget.duration)}
          onLoadedData={()=>{setReady(true);setFailed(false);if(scrub.current)seek();else reconcile();}}
          onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
          onTimeUpdate={event=>{if(!event.currentTarget.seeking)setPosition(event.currentTarget.currentTime);}}
          onSeeked={event=>{setPosition(event.currentTarget.currentTime);if(scrub.current)seek();}}
          onError={()=>{setFailed(true);setReady(false);setPlaying(false);}}/>
        <div className="motion-film-shade"/>
        <div className="motion-film-top"><span><i/>JOMBANG DALAM GERAK</span><span className="motion-film-index">JBG / 01</span></div>
        <div className="motion-film-caption"><span>SEBUAH SUDUT KOTA</span><strong>Ringin<br/>Contong<span>.</span></strong><div><span>Video dokumentasi</span><Link href="/pantau?camera=170" prefetch={false} aria-label="Buka CCTV live Ringin Contong"><ArrowUpRight size={22}/></Link></div></div>
        <span className="motion-corner motion-corner-a" aria-hidden="true"/><span className="motion-corner motion-corner-b" aria-hidden="true"/>
      </div>
    </div>
    <figcaption className="motion-controls">
      <div className="motion-control-row"><Button variant="ghost" size="icon" aria-label={playing?'Jeda video homepage':'Putar video homepage'} onClick={playPause}>{playing?<Pause size={17}/>:<Play size={17}/>}</Button><Button variant="ghost" className="motion-explore" aria-pressed={exploring} onClick={explore}><MoveHorizontal size={16}/>{exploring?'Mode jelajah':'Jelajahi video'}</Button><span className="motion-time" aria-live="off">{time(position)} <span>/ {time(duration||42.4)}</span></span></div>
      <input type="range" min={0} max={duration||42.4} step={.05} value={position} disabled={!duration} onChange={event=>scrubTo(Number(event.target.value))} aria-label="Posisi video Ringin Contong" aria-valuetext={`${time(position)} dari ${time(duration||42.4)}`}/>
      <p id="motion-video-description">{failed?<><span>Video belum termuat.</span><Button variant="ghost" onClick={()=>{setFailed(false);setActivated(true);video.current?.load();}}><RotateCcw size={12}/>Coba lagi</Button></>:exploring?'Geser timeline, atau gerakkan kursor di atas video.':'Satu pandangan baru ke kota yang kamu kenal.'}</p>
    </figcaption>
  </figure>;
}
