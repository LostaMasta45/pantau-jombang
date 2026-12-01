import Link from 'next/link';
import {ArrowUpRight, MapPin} from 'lucide-react';
import {BrandLogo} from '@/components/brand-logo';
import styles from './home-footer.module.css';

export function HomeFooter() {
  return <footer className={`${styles.footer} home-site-footer`}>
    <div className={styles.main}>
      <div className={styles.brand}>
        <Link href="/" aria-label="Pantau Jombang, beranda"><BrandLogo size="feature" onDark noTagline/></Link>
        <p>Dari Jombang, untuk Jombang.<br/>Satu tempat untuk merasa lebih dekat dengan kotamu.</p>
        <span className={styles.location}><MapPin size={14} aria-hidden="true"/>Jombang, Jawa Timur</span>
      </div>
      <div className={styles.invitation}><span>KOTA KITA. DALAM SATU PANDANGAN.</span><h2>Kotamu,<br/><em>selalu dekat.</em></h2><Link href="/pantau">Jelajahi kamera<ArrowUpRight size={18} aria-hidden="true"/></Link></div>
      <nav className={styles.links} aria-label="Navigasi footer">
        <span>JELAJAHI</span>
        <Link href="/pantau">Peta kamera<ArrowUpRight size={15} aria-hidden="true"/></Link>
        <Link href="/cuaca">Cuaca Jombang<ArrowUpRight size={15} aria-hidden="true"/></Link>
        <Link href="/pantau?view=list&favorites=1">Kamera favorit<ArrowUpRight size={15} aria-hidden="true"/></Link>
        <Link href="/privasi">Privasi & lokasi<ArrowUpRight size={15} aria-hidden="true"/></Link>
        <a href="https://saweria.co/pantaujombang" target="_blank" rel="noopener noreferrer">Dukung di Saweria<ArrowUpRight size={15} aria-hidden="true"/></a>
        <Link href="/admin" prefetch={false}>Ruang pengelola<ArrowUpRight size={15} aria-hidden="true"/></Link>
      </nav>
    </div>
    <div className={styles.bottom}><span>© 2026 Pantau Jombang · Penampil independen.</span><a href="https://cctv.jombangkab.go.id/v2/" target="_blank" rel="noreferrer">Sumber CCTV: Diskominfo Jombang<ArrowUpRight size={13} aria-hidden="true"/></a></div>
  </footer>;
}
