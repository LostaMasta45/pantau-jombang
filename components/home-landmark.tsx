import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Camera, MapPin, Navigation, Sparkles } from 'lucide-react';

export function HomeLandmark({ children }: { children: ReactNode }) {
  return <section className="home-landmark" aria-labelledby="hero-title">
    <div className="landmark-hero-layout">
      <div className="landmark-copy">{children}<a className="landmark-scroll-link" href="#pilihan"><span><ArrowDownRight size={17} aria-hidden="true" /></span>Kenali sudut kotamu</a></div>
      <div className="landmark-visual">
        <div className="landmark-artboard">
          <div className="landmark-ornaments" aria-hidden="true">
            <span className="landmark-backdrop-word">JBG</span>
            <span className="landmark-halo" />
            <div className="landmark-orbit-plane landmark-orbit-plane-one"><div className="landmark-ring-spin"><span className="landmark-satellite landmark-satellite-green" /><span className="landmark-satellite landmark-satellite-red" /></div></div>
            <div className="landmark-orbit-plane landmark-orbit-plane-two"><div className="landmark-ring-spin"><span className="landmark-satellite landmark-satellite-gold" /></div></div>
            <span className="landmark-spark landmark-spark-one">✳</span><span className="landmark-spark landmark-spark-two">✳</span>
            <span className="landmark-cross landmark-cross-one">+</span><span className="landmark-cross landmark-cross-two">+</span>
            <div className="landmark-note landmark-note-left"><span className="landmark-note-icon"><MapPin size={19} /></span><span>DARI JOMBANG<strong>Dekat di hati.</strong></span><span className="landmark-note-dot" /></div>
            <div className="landmark-note landmark-note-right"><span className="landmark-note-icon"><Navigation size={20} /></span><span>SUDUT KOTA<strong>Selalu ada cerita.</strong></span></div>
            <span className="landmark-side-label">IJO ABANG / JOMBANG</span>
            <span className="landmark-footprint" />
          </div>
          <figure className="landmark-tower">
            <Image src="/artwork/ringin-contong.png" alt="Ilustrasi Menara Ringin Contong dengan tandon hijau, pilar merah, inti biru dan pondasi batu" width={1086} height={1448} sizes="(max-width: 760px) 68vw, (max-width: 1100px) 35vw, 430px" quality={75} preload className="landmark-tower-image" />
          </figure>
          <span className="landmark-art-label"><Sparkles size={13} aria-hidden="true" />ILUSTRASI IKON KOTA</span>
        </div>
        <div className="landmark-caption"><span><MapPin size={16} aria-hidden="true" /><span><strong>Ringin Contong</strong><small>Jombang, Jawa Timur</small></span></span><Link href="/pantau?camera=170" prefetch={false} aria-label="Buka kamera Ringin Contong"><Camera size={17} aria-hidden="true" /><span>Buka kamera</span><ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      </div>
    </div>
    <div className="landmark-bottom-line" aria-hidden="true"><span>KOTA KITA. CERITA KITA.</span><span>01 / JOMBANG DALAM PANDANGAN</span></div>
  </section>;
}
