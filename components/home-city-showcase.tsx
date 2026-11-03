'use client';

import {useRef, useState} from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {AnimatePresence, LazyMotion, useReducedMotion} from 'motion/react';
import * as m from 'motion/react-m';
import {ArrowUpRight, Camera, MapPin, MoveUpRight} from 'lucide-react';

const loadFeatures = () => import('./explorer-motion-features').then(module => module.default);
const views = [
  {label: 'Ikon kota', src: '/artwork/ringin-contong.png', alt: 'Ilustrasi Menara Ringin Contong, ikon kota Jombang', kind: 'illustration', note: 'ILUSTRASI IKON KOTA'},
  {label: 'Dari jalan', src: '/photos/ringin-owner-street.jpg', alt: 'Foto dokumentasi Ringin Contong dan suasana jalan di sekitarnya', kind: 'photo', note: 'FOTO DOKUMENTASI'},
  {label: 'Dari dekat', src: '/photos/ringin-owner-portrait.jpg', alt: 'Foto dokumentasi Menara Ringin Contong dari dekat', kind: 'photo', note: 'FOTO DOKUMENTASI'},
];

export function HomeCityShowcase() {
  const [active, setActive] = useState(0);
  const keyboard = useRef(false);
  const reduced = useReducedMotion();
  const view = views[active];
  const instant = reduced || keyboard.current;
  return <LazyMotion features={loadFeatures} strict>
    <div className="city-showcase" data-reveal="100">
      <div className="city-canvas" data-kind={view.kind}>
        <div className="city-canvas-grid" aria-hidden="true"/>
        <span className="city-canvas-word" aria-hidden="true">JBG<span>.</span></span>
        <div className="city-canvas-top"><span><MapPin size={13} aria-hidden="true"/>JOMBANG, JAWA TIMUR</span><MoveUpRight size={18} aria-hidden="true"/></div>
        <div className="city-scene-stage">
          <AnimatePresence initial={false}>
            <m.div key={view.src} className={`city-scene city-scene-${view.kind}`} initial={{opacity: 0, transform: instant ? 'none' : 'translate3d(0, 12px, 0) scale(0.97)'}} animate={{opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)'}} exit={{opacity: 0}} transition={{duration: instant ? 0 : 0.25, ease: [0.23, 1, 0.32, 1]}}>
              <Image src={view.src} alt={view.alt} fill sizes="(max-width: 760px) 88vw, (max-width: 1100px) 48vw, 580px" quality={75} preload={active === 0} className="city-scene-image"/>
            </m.div>
          </AnimatePresence>
        </div>
        <span className="city-scene-note">{view.note}</span>
        <div className="city-coordinate" aria-hidden="true"><span>07°32′ S</span><span>112°14′ E</span><i/></div>
        <Link className="city-camera-shortcut" href="/pantau?camera=170" prefetch={false}><span><Camera size={19} aria-hidden="true"/></span><span>Lihat dari sini<strong>CCTV Ringin Contong</strong></span><ArrowUpRight size={20} aria-hidden="true"/></Link>
      </div>
      <div className="city-showcase-bottom"><div><strong>Satu tempat. Banyak sudut.</strong><span>Pilih cara melihat kotamu.</span></div><div className="city-view-options" role="group" aria-label="Sudut pandang Ringin Contong">{views.map((item, index) => <button type="button" key={item.label} aria-pressed={index === active} onPointerDown={() => {keyboard.current = false;}} onKeyDown={() => {keyboard.current = true;}} onClick={() => setActive(index)}><span className="sr-only">{item.label}</span><span aria-hidden="true">0{index + 1}</span></button>)}</div></div>
    </div>
  </LazyMotion>;
}
