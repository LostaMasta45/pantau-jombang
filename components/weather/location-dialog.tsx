'use client';

import {useLayoutEffect,useRef,type ReactNode} from 'react';
import {Dialog} from 'radix-ui';
import {X} from 'lucide-react';
import './location-dialog.css';

function LocationViewport({children}:{children:ReactNode}){
  const host=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const viewport=window.visualViewport;
    let frame=0;
    const update=()=>{
      const style=host.current?.style;
      if(!style)return;
      style.setProperty('--location-top',`${viewport?.offsetTop??0}px`);
      style.setProperty('--location-left',`${viewport?.offsetLeft??0}px`);
      style.setProperty('--location-height',`${viewport?.height??window.innerHeight}px`);
      style.setProperty('--location-width',`${viewport?.width??window.innerWidth}px`);
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    update();
    viewport?.addEventListener('resize',schedule);
    viewport?.addEventListener('scroll',schedule);
    window.addEventListener('resize',schedule);
    return()=>{cancelAnimationFrame(frame);viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
  },[]);
  return <div ref={host} className="wx-location-viewport">{children}</div>;
}

export function LocationDialog({children}:{children:ReactNode}){
  return <Dialog.Portal>
    <Dialog.Overlay className="wx-location-backdrop"/>
    <LocationViewport>
      <Dialog.Content className="wx-location-dialog tc-location-dialog" onOpenAutoFocus={event=>{
        if(window.matchMedia('(pointer:coarse)').matches){event.preventDefault();document.querySelector<HTMLElement>('.tc-location-dialog')?.focus({preventScroll:true});}
      }}>
        {children}
        <Dialog.Close className="wx-location-close" aria-label="Tutup pencarian lokasi"><X size={20} aria-hidden="true"/></Dialog.Close>
      </Dialog.Content>
    </LocationViewport>
  </Dialog.Portal>;
}
