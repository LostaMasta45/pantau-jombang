import type {Metadata,Viewport} from 'next';
import localFont from 'next/font/local';
import {IntroNavigationReset} from '@/components/intro-clock';
import {ThemeController} from '@/components/theme-controller';
import {MobileNavigationProvider} from '@/components/mobile-nav';
import {SaweriaSupportGate} from '@/components/saweria/saweria-gate';
import {VisitorAnalytics} from '@/components/visitor-analytics';
import {GoogleAnalytics} from '@/components/google-analytics';
import {themeInitScript} from '@/lib/theme';
import './globals.css';
import './theme.css';
import '@/components/mobile-nav.css';
import '@/components/weather/weather-shared.css';
const mobileFont=localFont({src:'./fonts/plus-jakarta-sans.woff2',variable:'--font-explorer-mobile',weight:'200 800',display:'swap',preload:false,fallback:['system-ui','sans-serif']});
const origin=process.env.NEXT_PUBLIC_SITE_URL||(process.env.VERCEL_URL?`https://${process.env.VERCEL_URL}`:'http://127.0.0.1:3012');
export const metadata:Metadata={metadataBase:new URL(origin),title:'Pantau Jombang · Peta CCTV Publik',description:'Jelajahi peta CCTV publik Jombang, simpan kamera favorit dan lihat gambar dalam layar penuh. Snapshot audit selalu diberi tanggal.',alternates:{canonical:'/'},verification:{google:'-Cjnfo8bqTJ23M2CzMIhg2J1RavOXijToR_nKAjym98'},openGraph:{title:'Pantau Jombang · Jombang, lebih dekat.',description:'Peta kamera ruang publik, favorit dan fullscreen. Penampil independen dengan snapshot audit bertanggal.',type:'website',locale:'id_ID',images:[{url:'/snapshots/96.webp',alt:'Snapshot audit Perbatasan Mojoagung Barat, 2 November 2026'}]},twitter:{card:'summary_large_image'},robots:{index:true,follow:true}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id" className={mobileFont.variable} data-theme="light" suppressHydrationWarning><head><script id="pantau-theme" dangerouslySetInnerHTML={{__html:themeInitScript}}/></head><body><IntroNavigationReset/><ThemeController/><MobileNavigationProvider>{children}</MobileNavigationProvider><SaweriaSupportGate/><VisitorAnalytics/><GoogleAnalytics/></body></html>;}
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#F8F5EF'};
