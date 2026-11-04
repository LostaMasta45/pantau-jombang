import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import { HomeLandmarkModel } from './home-landmark-model';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Camera, MapPin, Sparkles } from 'lucide-react';

export function HomeLandmark({ children }: { children: ReactNode }) {
  preload('/models/menara-ringin-contong-ready.glb', {as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'high'});
  return <section className="home-landmark" aria-labelledby="hero-title">
    <div className="landmark-hero-layout">
      <div className="landmark-copy">{children}<a className="landmark-scroll-link" href="#pilihan"><span><ArrowDownRight size={17} aria-hidden="true" /></span>Kenali sudut kotamu</a></div>
      <div className="landmark-visual">
        <div className="landmark-artboard">
          <div className="landmark-ornaments" aria-hidden="true">
            <span className="landmark-halo" />
            <div className="landmark-orbit-plane landmark-orbit-plane-one"><div className="landmark-ring-spin"><span className="landmark-satellite landmark-satellite-green" /><span className="landmark-satellite landmark-satellite-red" /></div></div>
            <span className="landmark-spark landmark-spark-two">✳</span>
            <span className="landmark-footprint" />
          </div>
          <HomeLandmarkModel />
          <span className="landmark-art-label"><Sparkles size={13} aria-hidden="true" />IKON KOTA</span>
        </div>
        <div className="landmark-caption"><span><MapPin size={16} aria-hidden="true" /><span><strong>Ringin Contong</strong><small>Jombang, Jawa Timur</small></span></span><Link href="/pantau?camera=170" prefetch={false} aria-label="Buka kamera Ringin Contong"><Camera size={17} aria-hidden="true" /><span>Buka kamera</span><ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      </div>
    </div>
    <div className="landmark-bottom-line" aria-hidden="true"><span>KOTA KITA. CERITA KITA.</span><span>01 / JOMBANG DALAM PANDANGAN</span></div>
  </section>;
}
