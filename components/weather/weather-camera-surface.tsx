'use client';
import {useLayoutEffect,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';

// Move the same portal host so the media node survives focus and layout changes.
export function WeatherCameraSurface({host,focus,children}:{host:HTMLElement|null;focus:boolean;children:ReactNode}){
  const [mount]=useState(()=>typeof document==='undefined'?null:document.createElement('div'));
  useLayoutEffect(()=>{
    const target=focus?document.body:host;
    if(!mount||!target)return;
    const active=document.activeElement instanceof HTMLElement&&mount.contains(document.activeElement)?document.activeElement:null;
    target.append(mount);
    active?.focus({preventScroll:true});
  },[host,focus,mount]);
  useLayoutEffect(()=>()=>mount?.remove(),[mount]);
  return mount?createPortal(children,mount):null;
}
