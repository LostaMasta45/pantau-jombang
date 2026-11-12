import type {Metadata} from 'next';
import Link from 'next/link';
import Form from 'next/form';
import {ArrowUpRight,ArrowRight,Camera,Map,MapPin,Search,Star,Expand,ShieldCheck,Route,GitFork,Building2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {ThemeToggle} from '@/components/theme-toggle';
import {HomeLandmark} from '@/components/home-landmark';
import {HomeCameraPicks} from '@/components/home-camera-picks';
import {HomeWelcome} from '@/components/home-welcome';
import {HomeFooter} from '@/components/home-footer';
import {HomeManifestoCard} from '@/components/home-manifesto-card';
import {BrandLogo} from '@/components/brand-logo';
import {PublicVisitorStats} from '@/components/public-visitor-stats';
import {HomeWeatherSummary} from '@/components/weather/home-weather-summary';
import {cameras,categories} from '@/lib/catalog';
import './home.css';
export const metadata:Metadata={title:'Pantau Jombang — Dekat dengan kotamu.',description:'Sebelum berangkat, lihat dulu. Jelajahi CCTV publik Jombang lewat peta, buka kamera pilihanmu, dan simpan sudut kota favorit.',alternates:{canonical:'/'},openGraph:{title:'Pantau Jombang — Dekat dengan kotamu.',description:'Satu tempat untuk melihat jalan, persimpangan, dan ruang publik Jombang.',url:'/',images:[{url:'/artwork/ringin-contong.png',alt:'Ilustrasi Menara Ringin Contong, Jombang',width:1086,height:1448}]}};
const categoryIcons:Record<string,typeof MapPin>={'Perbatasan':Route,'Persimpangan':GitFork,'Jalan Perkotaan':Building2,'Area Publik':MapPin};
const picks=[134,122,151,123,135,114,145,96,140,141].flatMap(id=>{const camera=cameras.find(item=>item.id===id);return camera?[camera]:[];});
export default function HomePage(){
  return <div className="home-page">
    <HomeWelcome/>
    <a className="skip-link" href="#home-content">Langsung ke konten</a>
    <header className="home-header"><Link href="/" className="site-brand-link" aria-label="Pantau Jombang, beranda"><BrandLogo noTagline/></Link><nav aria-label="Navigasi desktop"><Link href="/pantau" prefetch={false}>Jelajahi peta</Link><Link href="/cuaca" prefetch={false}>Cuaca</Link><a href="#pilihan">Pilihan kamera</a><a href="#tentang">Tentang kami</a></nav><div className="home-header-actions"><ThemeToggle/><Button asChild className="home-header-cta"><Link href="/pantau" prefetch={false}>Mulai pantau<ArrowUpRight size={16} aria-hidden="true"/></Link></Button></div></header>
    <main id="home-content">
      <HomeLandmark>
        <div className="hero-copy"><p className="home-kicker hero-local-label"><span className="ijo-abang-mark" aria-hidden="true"><i/><i/></span>DARI KOTA, UNTUK KITA</p><h1 id="hero-title"><span className="type-green">Jombang,</span><br/><span className="type-red">lebih dekat<span className="hero-period">.</span></span></h1><div className="hero-lower"><p className="hero-intro">Sebelum berangkat, lihat dulu.</p><p>Cek jalan yang akan kamu lewati, temukan kamera publik, dan simpan sudut favoritmu.</p><div className="hero-actions"><Button asChild className="home-primary"><Link href="/pantau" prefetch={false}>Jelajahi kamera<ArrowUpRight size={18} aria-hidden="true"/></Link></Button><Link className="home-text-link" href="/pantau?view=list" prefetch={false}>Daftar kamera<ArrowRight size={16} aria-hidden="true"/></Link></div><ul className="hero-proof" aria-label="Informasi layanan"><li><Camera size={18} aria-hidden="true"/><div><strong>{cameras.length} kamera</strong><span>Dalam katalog publik</span></div></li><li><ShieldCheck size={18} aria-hidden="true"/><div><strong>Tanpa akun</strong><span>Langsung jelajah</span></div></li></ul></div></div>
      </HomeLandmark>
      <div className="home-strip"><span className="home-ijo-abang"><strong className="type-green">Ijo.</strong><strong className="type-red">Abang.</strong><span>Jombang.</span></span><span className="strip-message">Kota yang kita kenal. Sudut yang ingin kita lihat.</span><span className="strip-signature"><MapPin size={14} aria-hidden="true"/>JOMBANG, JAWA TIMUR</span></div>
      <section className="home-discover home-section" aria-labelledby="discover-title">
        <div><p className="home-kicker">MULAI DARI LOKASIMU</p><h2 id="discover-title">Hari ini, mau ke <span className="type-red">mana?</span></h2><p>Cari jalan atau tempat yang ingin kamu lihat.</p></div>
        <div className="home-discover-controls">
          <Form action="/pantau" prefetch={false} className="home-location-search">
            <input type="hidden" name="view" value="list"/>
            <label htmlFor="home-location" className="sr-only">Nama jalan, lokasi, atau nomor kamera</label>
            <Search size={20} aria-hidden="true"/>
            <Input id="home-location" name="q" type="search" maxLength={120} placeholder="Cari jalan atau lokasi..."/>
            <Button type="submit" aria-label="Cari kamera berdasarkan lokasi"><ArrowUpRight size={21} aria-hidden="true"/></Button>
          </Form>
          <div className="home-category-links" aria-label="Jelajahi kategori kamera">{categories.filter(category=>category!=='Semua').map(category=>{const Icon=categoryIcons[category]??MapPin;return <Link key={category} href={`/pantau?view=list&category=${encodeURIComponent(category)}`} prefetch={false}><Icon size={17} aria-hidden="true"/><span>{category}</span><ArrowUpRight size={13} aria-hidden="true"/></Link>;})}</div>
        </div>
      </section>
      <HomeWeatherSummary/>
      <section className="home-picks home-section" id="pilihan" aria-labelledby="picks-title"><div className="section-heading"><div><p className="home-kicker">01 / SUDUT PILIHAN</p><h2 id="picks-title">Satu kota.<br/><span className="type-red">Banyak cerita.</span></h2></div><div><p>Lihat kotamu bergerak, sekarang.<br/>Tayangan live langsung dari kamera publik.</p><Link className="home-text-link" href="/pantau?view=list" prefetch={false}>Jelajahi semua kamera<ArrowUpRight size={17} aria-hidden="true"/></Link></div></div><HomeCameraPicks candidates={picks}/><p className="home-live-note">Pilih kamera untuk membuka tayangan. CCTV bersumber dari Diskominfo Jombang; ketersediaan mengikuti sumber.</p></section>
      <section className="home-manifesto home-section" id="tentang" aria-labelledby="manifesto-title">
        <HomeManifestoCard>
          <div className="manifesto-story">
            <div className="manifesto-intro" data-manifesto-reveal>
              <p className="home-kicker">KOTA KITA. DALAM SATU PANDANGAN.</p>
              <h2 id="manifesto-title"><span className="type-green">Ijo Abang.</span><br/><span className="type-red">Dekat di hati.</span></h2>
            </div>
            <div className="manifesto-copy" data-manifesto-reveal>
              <p>Kami percaya, melihat kotamu seharusnya sesederhana membuka peta. Pantau Jombang menyatukan kamera publik dalam satu pengalaman yang ringan, mudah dijelajahi, dan nyaman di genggaman.</p>
              <p>Untuk kamu yang bersiap berangkat, ingin melihat suasana jalan, atau sekadar merasa lebih dekat dengan Jombang.</p>
              <Link className="manifesto-explore" href="/pantau" prefetch={false}>Lihat sudut kotamu<ArrowUpRight size={19} aria-hidden="true"/></Link>
            </div>
          </div>
          <div className="manifesto-catalog" data-manifesto-reveal>
            <div className="manifesto-catalog-heading"><span>JOMBANG, TERHUBUNG.</span><Camera size={20} strokeWidth={1.5} aria-hidden="true"/></div>
            <dl className="manifesto-stats">
              <div className="manifesto-stat-main"><dt>Kamera dalam katalog</dt><dd>{cameras.length}<span aria-hidden="true">.</span></dd></div>
              <div className="manifesto-stat-pair">
                <div><dt>Kategori lokasi</dt><dd>{categories.length-1}</dd></div>
                <div><dt>Kota yang kita kenal</dt><dd>1</dd></div>
              </div>
            </dl>
            <p className="manifesto-catalog-note"><MapPin size={14} aria-hidden="true"/>Banyak sudut. Satu rasa dekat.</p>
          </div>
        </HomeManifestoCard>
      </section>
      <section className="home-how home-section"><div className="section-heading"><div><p className="home-kicker">02 / DIBUAT UNTUK MEMUDAHKAN</p><h2>Buka. Pilih.<br/><span className="type-red">Langsung pantau.</span></h2></div><p>Tanpa instal aplikasi.<br/>Buka, pilih, dan lihat.</p></div><div className="home-steps">{[{icon:Map,href:'/pantau',action:'Buka peta',title:'Temukan lokasinya.',text:'Geser peta atau cari nama jalan. Kamera tanpa titik peta tetap bisa kamu temukan di daftar.'},{icon:Expand,href:'/pantau?view=list',action:'Pilih kamera',title:'Lihat lebih leluasa.',text:'Buka kamera pilihanmu, perluas layar, dan perbesar gambar untuk melihat detail dari sumber.'},{icon:Star,href:'/pantau?view=list&favorites=1',action:'Buka favorit',title:'Simpan sudut favorit.',text:'Tandai lokasi yang sering kamu lihat. Pilihanmu tersimpan di browser, siap dibuka lagi.'}].map(({icon:Icon,title,text,href,action},i)=><article key={title}><div><Icon size={24} aria-hidden="true"/><span>0{i+1}</span></div><h3>{title}</h3><p>{text}</p><Link className="home-step-link" href={href} prefetch={false}>{action}<ArrowUpRight size={15} aria-hidden="true"/></Link></article>)}</div></section>
      <section className="home-source home-section"><ShieldCheck size={27}/><div><h2>Sumbernya jelas.<br/><span className="type-red">Informasinya jujur.</span></h2><p>Pantau Jombang adalah penampil independen. Tayangan berasal dari CCTV publik Dinas Kominfo Kabupaten Jombang. Ketersediaan dan kualitas gambar mengikuti sumber. Status live ditampilkan setelah gambar dari sumber diterima.</p><a href="https://cctv.jombangkab.go.id/v2/" target="_blank" rel="noreferrer" className="home-text-link">Kunjungi sumber resmi<ArrowUpRight size={16}/></a></div></section>
      <section className="home-last-call"><p className="home-kicker">KOTAMU MASIH DI SINI.</p><h2>Jombang,<br/><span className="type-red">selalu dekat.</span></h2><Button asChild className="home-primary"><Link href="/pantau" prefetch={false}>Buka peta kamera<ArrowUpRight size={21}/></Link></Button><span className="last-call-mark" aria-hidden="true">✳</span></section>
    </main>
    <PublicVisitorStats/>
    <HomeFooter/>
  </div>;
}
