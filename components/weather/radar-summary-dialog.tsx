'use client';

import Link from 'next/link';
import {Drawer} from '@base-ui/react/drawer';
import {CloudRain,X,ArrowUpRight} from 'lucide-react';
import type {RefObject} from 'react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {RadarPanel} from './weather-panels';

export function RadarSummaryDialog({open,onOpenChange,desktop,returnFocus}:{open:boolean;onOpenChange:(open:boolean)=>void;desktop:boolean;returnFocus:RefObject<HTMLElement|null>}){
  const title=<><CloudRain size={24} aria-hidden="true"/>Pantauan hujan Jombang</>;
  const description='Status langsung Satelit BMKG Himawari-9, waktu pembaruan terbaru, dan panduan 4 warna hujan.';
  const footer=<footer className="radar-summary-footer"><Link className="weather-action" href="/cuaca">Buka peta hujan lengkap<ArrowUpRight size={18} aria-hidden="true"/></Link></footer>;
  if(desktop)return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="radar-summary-dialog" closeLabel="Tutup pantauan hujan" onCloseAutoFocus={event=>{if(returnFocus.current?.isConnected){event.preventDefault();returnFocus.current.focus({preventScroll:true});}}}><header className="radar-summary-header"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></header><div className="radar-summary-content">{open&&<RadarPanel/>}</div>{footer}</DialogContent></Dialog>;
  return <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down"><Drawer.Portal><Drawer.Backdrop className="radar-summary-backdrop"/><Drawer.Viewport className="radar-summary-viewport"><Drawer.Popup className="radar-summary-dialog" finalFocus={()=>returnFocus.current??true}>
    <header className="radar-summary-header"><span className="radar-summary-grip" aria-hidden="true"/><Drawer.Title>{title}</Drawer.Title><Drawer.Description>{description}</Drawer.Description><Drawer.Close className="radar-summary-close" aria-label="Tutup pantauan hujan"><X size={20}/></Drawer.Close></header>
    <Drawer.Content className="radar-summary-content" data-base-ui-swipe-ignore>{open&&<RadarPanel/>}</Drawer.Content><Drawer.Content className="radar-summary-actions" data-base-ui-swipe-ignore>{footer}</Drawer.Content>
  </Drawer.Popup></Drawer.Viewport></Drawer.Portal></Drawer.Root>;
}
