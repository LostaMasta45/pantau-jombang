'use client';
import Link from 'next/link';
import {Home,Map,LayoutGrid,Star,Info} from 'lucide-react';
import {Button} from '@/components/ui/button';
type Tab='home'|'map'|'list'|'favorites'|'info';
export function MobileNav({active='home',onChange,variant='default'}:{active?:Tab;onChange?:(tab:Tab)=>void;variant?:'default'|'explorer'}){
  const items=[{id:'home' as const,label:'Beranda',icon:Home,href:'/'},{id:'list' as const,label:'Kamera',icon:LayoutGrid,href:'/pantau?view=list'},{id:'map' as const,label:'Peta',icon:Map,href:'/pantau'},{id:'favorites' as const,label:'Favorit',icon:Star,href:'/pantau?view=list&favorites=1'},{id:'info' as const,label:'Tentang',icon:Info,href:'/#tentang'}];
  return <nav className={`mobile-dock ${variant==='explorer'?'explorer-dock':''}`} aria-label="Navigasi utama mobile">{variant==='default'&&<div className="dock-surface" aria-hidden="true"><svg viewBox="0 0 400 90" preserveAspectRatio="none"><path d="M26 15H140C155 15 156 2 174 2H226C244 2 245 15 260 15H374Q398 15 398 39V68Q398 88 374 88H26Q2 88 2 68V39Q2 15 26 15Z"/></svg></div>}{items.map(({id,label,icon:Icon,href})=>{const content=<><span className="dock-icon"><Icon size={id==='map'?24:21}/></span><span>{label}</span></>;return onChange&&id!=='home'?<Button key={id} variant="ghost" aria-current={active===id?'page':undefined} className={`dock-item ${id==='map'?'dock-map':''}`} onClick={()=>onChange(id)}>{content}</Button>:<Link key={id} href={href} prefetch={false} aria-current={active===id?'page':undefined} className={`dock-item ${id==='map'?'dock-map':''}`}>{content}</Link>;})}</nav>;
}
