import Link from 'next/link';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { MobileNav } from '@/components/mobile-nav';

export default function NotFound() {
  return <><main className="not-found-page">
    <header><Link href="/">Pantau Jombang.</Link><ThemeToggle /></header>
    <section><MapPin size={40} aria-hidden="true" /><p>404 / HALAMAN TIDAK DITEMUKAN</p><h1>Sudut ini belum ada.</h1><p>Kembali ke beranda atau jelajahi kamera Jombang lewat peta.</p><div><Button asChild><Link href="/">Ke beranda</Link></Button><Button asChild variant="outline"><Link href="/pantau" prefetch={false}>Jelajahi peta<ArrowUpRight size={16} aria-hidden="true" /></Link></Button></div></section>
  </main><MobileNav active={null}/></>;
}
