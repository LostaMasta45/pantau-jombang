'use client';

import {memo, type CSSProperties, type ReactNode} from 'react';
import {m} from 'motion/react';
import {Navigation2} from 'lucide-react';
import {CameraLoadingArt, useLoadingReducedMotion} from '@/components/camera-loading-art';
import './home-loading-screen.css';

export const loadingConcepts = [
  {id: 'watch', name: 'Dalam pandangan', description: 'Kamera menyapu. Kota mulai terbuka.', style: 'ILUSTRATIF', headline: 'Kotamu. Dalam pandangan.', status: 'Membuka pandangan'},
  {id: 'radar', name: 'Denyut kota', description: 'Satu radar, banyak titik yang terhubung.', style: 'SPASIAL', headline: 'Setiap sudut, terhubung.', status: 'Menelusuri sudut kota'},
  {id: 'mosaic', name: 'Empat sudut', description: 'Empat kamera. Satu denyut kota.', style: 'CITY GRID', headline: 'Banyak sudut. Satu kota.', status: 'Menyatukan sudut kota'},
  {id: 'focus', name: 'Titik fokus', description: 'Lensa bergerak. Jombang jadi lebih dekat.', style: 'OPTIK', headline: 'Jombang, lebih dekat.', status: 'Menemukan fokus'},
] as const;

export type LoadingConcept = typeof loadingConcepts[number]['id'];

/** Compositor-friendly loops; reduced motion replaces movement with a gentle fade. */
function Loop({children, className, transforms, opacity, duration = 4.8, delay = 0, times, linear = false, reduced, style}: {
  children?: ReactNode;
  className?: string;
  transforms?: string[];
  opacity?: number[];
  duration?: number;
  delay?: number;
  times?: number[];
  linear?: boolean;
  reduced: boolean;
  style?: CSSProperties;
}) {
  return <m.div className={className} style={style}
    initial={{transform: reduced ? 'none' : transforms?.[0], opacity: reduced ? .68 : opacity?.[0]}}
    animate={reduced ? {transform: 'none', opacity: [.68, 1, .68]} : {transform: transforms, opacity}}
    transition={{duration: reduced ? 4.8 : duration, delay, times: reduced ? undefined : times, repeat: Infinity, ease: linear || reduced ? 'linear' : [.77, 0, .175, 1]}}
  >{children}</m.div>;
}

const radarPoints = [{left: '29%', top: '29%'}, {left: '72%', top: '35%'}, {left: '65%', top: '73%'}, {left: '25%', top: '67%'}];

function RadarAnimation({reduced}: {reduced: boolean}) {
  return <div className="loader-radar">
    <div className="loader-radar-disc">
      <svg viewBox="0 0 240 240" fill="none" className="loader-radar-streets"><path d="m18 86 57 8 31-60m-45 170 27-65 91 13 48-42M39 42l58 76 73 78M126 15l-7 110 95 33M14 139l102-15 73-81" stroke="currentColor" strokeWidth="3" /><path d="M49 24v192M192 24v192M24 63h192M24 183h192" stroke="currentColor" strokeWidth="1" /></svg>
      <div className="loader-radar-ring loader-radar-ring-one" /><div className="loader-radar-ring loader-radar-ring-two" /><div className="loader-radar-cross" />
      <Loop reduced={reduced} className="loader-radar-sweep" transforms={['rotate(0deg)', 'rotate(360deg)']} duration={4.8} linear />
      {radarPoints.map((point, index) => <div className="loader-radar-point" style={point} key={index}>
        <Loop reduced={reduced} className="loader-radar-ping" transforms={['scale(.65)', 'scale(2.8)']} opacity={[.65, 0]} duration={2.4} delay={index * .6} linear />
        <Loop reduced={reduced} className="loader-radar-dot" opacity={[.35, 1, .35]} duration={2.4} delay={index * .6} />
      </div>)}
      <div className="loader-radar-center"><Navigation2 size={18} fill="currentColor" /></div>
    </div>
    <span className="loader-radar-north loader-art-label">U</span><span className="loader-art-label loader-radar-coordinate">JOMBANG / JAWA TIMUR</span>
  </div>;
}

function FeedArt({index, reduced}: {index: number; reduced: boolean}) {
  return <div className={`loader-feed-art loader-feed-art-${index}`}>
    <svg viewBox="0 0 140 90" fill="none">
      {index === 0 ? <>
        <path d="M0 49h140M71 0v90" stroke="var(--primary)" opacity=".09" strokeWidth="30" />
        <path d="M0 49h140M71 0v90" stroke="var(--theme-gold)" strokeWidth=".7" strokeDasharray="5 5" />
        <path d="M10 14h31v18H10zm88 0h29v17H98zM11 70h32v13H11z" fill="var(--primary)" opacity=".22" />
        <path d="M13 14h25v3H13zm88 0h23v3h-23z" fill="var(--theme-secondary)" opacity=".7" />
        <path d="M107 72h19v12h-19z" fill="var(--theme-secondary)" opacity=".22" />
        {[38, 42, 46, 50, 54, 58].map(y => <path key={y} d={`M47 ${y}h6m36 0h6`} stroke="var(--surface)" strokeWidth="2" />)}
        <circle cx="47" cy="22" r="4" fill="var(--primary)" opacity=".5" /><circle cx="97" cy="76" r="4" fill="var(--primary)" opacity=".4" />
      </> : index === 1 ? <>
        <circle cx="103" cy="27" r="15" fill="var(--theme-secondary)" opacity=".13" />
        <path d="M8 68V48h13V35h12v33m72 0V43h11V32h10v36" stroke="var(--primary)" strokeWidth="2" opacity=".13" />
        <path d="M0 73h140M0 79h140" stroke="var(--primary)" opacity=".22" />
        <path d="M51 71h40l-5-7H56l-5 7Zm8-7h24V33H59v31Zm-5-31h34l-6-7H60l-6 7Zm11-7h12V15H65v11Z" fill="var(--primary)" opacity=".8" />
        <path d="M54 30h34v3H54zm7 30h20v4H61zM65 15h12v3H65z" fill="var(--theme-secondary)" />
        <circle cx="71" cy="43" r="5" fill="var(--background)" /><path d="M71 39v4l3 2" stroke="var(--theme-secondary)" strokeWidth="1.5" />
        <path d="M22 73V54m93 19V54" stroke="var(--primary)" strokeWidth="2" opacity=".5" /><circle cx="22" cy="51" r="8" fill="var(--primary)" opacity=".3" /><circle cx="115" cy="51" r="9" fill="var(--primary)" opacity=".25" />
      </> : index === 2 ? <>
        <path d="M0 32h140v31H0z" fill="var(--primary)" opacity=".08" />
        {[26, 40, 54, 68, 82, 96, 110].map(x => <path key={x} d={`M${x} 37v21`} stroke="var(--primary)" strokeWidth="6" opacity=".2" />)}
        <path d="M0 26h140M0 69h140" stroke="var(--theme-gold)" strokeWidth="1" />
        <path d="M19 27V15m103 54v12" stroke="var(--primary)" strokeWidth="2" /><rect x="14" y="11" width="10" height="4" rx="1" fill="var(--theme-secondary)" /><rect x="117" y="80" width="10" height="4" rx="1" fill="var(--theme-secondary)" />
        <circle cx="39" cy="15" r="6" fill="var(--primary)" opacity=".3" /><circle cx="102" cy="78" r="6" fill="var(--primary)" opacity=".3" />
      </> : <>
        <path d="m27 90 31-90h25l31 90" fill="var(--primary)" opacity=".1" />
        <path d="m32 90 29-90m49 90L80 0" stroke="var(--theme-secondary)" strokeWidth="1" opacity=".5" />
        <path d="M70 0v90" stroke="var(--theme-gold)" strokeDasharray="6 6" />
        <path d="M12 26h23V7H12zm95 8h22V13h-22zM8 65h15V46H8zm109 4h19V48h-19z" fill="var(--primary)" opacity=".2" />
        <path d="M12 7h23v3H12zm105 41h19v3h-19z" fill="var(--theme-secondary)" opacity=".6" />
        <circle cx="38" cy="39" r="5" fill="var(--primary)" opacity=".35" /><circle cx="101" cy="74" r="6" fill="var(--primary)" opacity=".35" />
      </>}
    </svg>
    {index === 1 ? <>
      <Loop reduced={reduced} className="loader-feed-detection" transforms={['scale(1.09)', 'scale(.94)', 'scale(.94)', 'scale(1.09)']} opacity={[.3, 1, 1, .3]} duration={6.4}><i /><i /><i /><i /></Loop>
      <Loop reduced={reduced} className="loader-feed-landmark-glint" opacity={[.2, .8, .2]} duration={3.2} />
    </> : <>
      <Loop reduced={reduced} className={`loader-feed-vehicle${index === 2 ? ' loader-feed-person' : ''}`} transforms={index === 3 ? ['translate(-8px, -48px) scale(.6)', 'translate(18px, 55px) scale(1.2)'] : ['translateX(-84px)', 'translateX(84px)']} opacity={[0, 1, 1, 0]} duration={index === 2 ? 6.4 : 4.8} delay={index * .4} linear />
      <Loop reduced={reduced} className={`loader-feed-vehicle loader-feed-vehicle-return${index === 2 ? ' loader-feed-person' : ''}`} transforms={index === 3 ? ['translate(-18px, 55px) scale(1.2)', 'translate(8px, -48px) scale(.6)'] : ['translateX(84px)', 'translateX(-84px)']} opacity={[0, 1, 1, 0]} duration={index === 2 ? 6.4 : 4.8} delay={1.6 + index * .4} linear />
    </>}
    <Loop reduced={reduced} className="loader-feed-scan" transforms={['translateY(-30px)', 'translateY(110px)']} opacity={[0, .5, 0]} duration={6.4} delay={index * 1.6} linear />
  </div>;
}

const mosaicFeedNames = ['PERSIMPANGAN', 'RINGIN CONTONG', 'RUANG PUBLIK', 'JALAN KOTA'];

function MosaicAnimation({reduced}: {reduced: boolean}) {
  return <div className="loader-mosaic">
    <div className="loader-mosaic-toolbar"><span><i />PANTAU / CITY GRID</span><div className="loader-mosaic-signal">{[0, 1, 2, 3].map(index => <Loop key={index} reduced={reduced} opacity={[.3, 1, .3]} duration={2.4} delay={index * .2} />)}</div></div>
    <div className="loader-mosaic-feeds">
      {mosaicFeedNames.map((name, index) => <div key={name} className="loader-feed">
        <FeedArt index={index} reduced={reduced} />
        <div className="loader-feed-hud"><span>CAM / 0{index + 1}</span><Loop reduced={reduced} className="loader-feed-rec" opacity={[.35, 1, .35]} duration={2.4} delay={index * .4} /></div>
        <span className="loader-feed-name">{name}</span>
        <Loop reduced={reduced} className="loader-feed-active" opacity={[0, 1, 1, 0, 0]} times={[0, .04, .2, .25, 1]} duration={6.4} delay={index * 1.6}><i /><i /><i /><i /></Loop>
      </div>)}
    </div>
    <div className="loader-mosaic-node">
      <Loop reduced={reduced} className="loader-mosaic-node-ping" transforms={['scale(.95)', 'scale(1.9)']} opacity={[.5, 0]} duration={3.2} linear />
      <svg viewBox="0 0 24 24" fill="none"><path d="m4 7 3-3 13 4-3 8L4 12V7Zm3-3 13 4M10 14v5H6m4-2 4-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="15" cy="10" r="2" fill="currentColor" /></svg>
    </div>
    <div className="loader-mosaic-footer"><span>4 SUDUT <i /> 1 KOTA</span><div className="loader-mosaic-channel">{mosaicFeedNames.map((name, index) => <Loop key={name} reduced={reduced} opacity={[.2, 1, 1, .2, .2]} times={[0, .04, .2, .25, 1]} duration={6.4} delay={index * 1.6} />)}</div><span>JOMBANG</span></div>
  </div>;
}

function FocusAnimation({reduced}: {reduced: boolean}) {
  return <div className="loader-focus">
    <Loop reduced={reduced} className="loader-focus-brackets" transforms={['scale(1.08)', 'scale(.94)', 'scale(.94)', 'scale(1.08)']}><i /><i /><i /><i /></Loop>
    <Loop reduced={reduced} className="loader-focus-dial" transforms={['rotate(-30deg)', 'rotate(30deg)', 'rotate(-30deg)']}>
      {Array.from({length: 24}, (_, index) => <span key={index} style={{transform: `rotate(${index * 15}deg)`}} />)}
    </Loop>
    <div className="loader-focus-lens">
      <Loop reduced={reduced} className="loader-focus-iris" transforms={['rotate(0deg) scale(1.08)', 'rotate(60deg) scale(.85)', 'rotate(60deg) scale(.85)', 'rotate(0deg) scale(1.08)']}>
        {Array.from({length: 6}, (_, index) => <span className="loader-focus-blade" key={index} style={{transform: `rotate(${index * 60}deg)`}} />)}
      </Loop>
      <Loop reduced={reduced} className="loader-focus-pupil" transforms={['scale(.75)', 'scale(1.14)', 'scale(1.14)', 'scale(.75)']}><span /></Loop>
      <span className="loader-focus-reticle" />
    </div>
    <span className="loader-art-label loader-focus-label">PANTAU / AUTO FOCUS</span>
  </div>;
}

const animations = {watch: CameraLoadingArt, radar: RadarAnimation, mosaic: MosaicAnimation, focus: FocusAnimation};

const LoadingArtwork = memo(function LoadingArtwork({concept, reduced}: {concept: LoadingConcept; reduced: boolean}) {
  const Animation = animations[concept];
  return <div className="home-loader-art" aria-hidden="true"><Animation reduced={reduced} /></div>;
});

/** Shared artwork; the parent controls optional introductory progress. */
export function HomeLoadingScreen({concept, fullscreen = false, preview = true, progress}: {concept: LoadingConcept; fullscreen?: boolean; preview?: boolean; progress?: number}) {
  const reduced = useLoadingReducedMotion();
  const info = loadingConcepts.find(item => item.id === concept)!;
  const percentage = progress === undefined ? undefined : Math.min(100, Math.max(1, Math.round(progress)));

  return <section className={`home-loader home-loader-${concept}${fullscreen ? ' home-loader-fullscreen' : ''}`} aria-label={`Animasi ${info.name}`}>
    <div className="home-loader-grid" aria-hidden="true" />
    <div className="home-loader-top"><span>PANTAU<span className="home-loader-brand-dot">.</span><small>JOMBANG</small></span><span className="home-loader-preview-label">{preview ? 'PRATINJAU' : 'SELAMAT DATANG'}</span></div>
    <div className="home-loader-content">
      <LoadingArtwork concept={concept} reduced={reduced} />
      <div className="home-loader-copy"><h3>{concept === 'mosaic' ? <>Banyak sudut. <span>Satu kota.</span></> : info.headline}</h3><p>Dari Jombang, untuk Jombang.</p></div>
    </div>
    <div className="home-loader-bottom">
      <div className="home-loader-status" aria-hidden="true"><span>{info.status}<span className="home-loader-dots">{[0, 1, 2].map(index => <m.span key={index} initial={{opacity: .25}} animate={{opacity: reduced ? [.68, 1, .68] : [.25, 1, .25]}} transition={{duration: reduced ? 4.8 : 1.8, delay: index * .3, repeat: Infinity, ease: 'linear'}}>.</m.span>)}</span></span>{percentage === undefined ? <span>MOHON TUNGGU</span> : <strong className="home-loader-percentage">{percentage}%</strong>}</div>
      {percentage === undefined ? <div className="home-loader-track" aria-hidden="true"><Loop reduced={reduced} transforms={['translateX(-105%)', 'translateX(340%)']} duration={3.2} linear /></div> : <div className="home-loader-track" role="progressbar" aria-label="Menyiapkan beranda" aria-valuemin={1} aria-valuemax={100} aria-valuenow={percentage}><div className="home-loader-progress-fill" style={{transform: `scaleX(${percentage / 100})`}} /></div>}
    </div>
  </section>;
}
