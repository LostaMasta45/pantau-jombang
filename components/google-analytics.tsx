'use client';
import Script from 'next/script';
import {useEffect} from 'react';
const measurementId=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
export function GoogleAnalytics(){
  useEffect(()=>{if(!measurementId)return;const onClick=(event:MouseEvent)=>{const target=event.target instanceof Element?event.target.closest('a,button'):null;if(!target||!window.gtag)return;window.gtag('event','click',{link_text:(target.textContent||'').trim().slice(0,100),link_url:target instanceof HTMLAnchorElement?target.href:undefined,element:target.tagName.toLowerCase()});};document.addEventListener('click',onClick,true);return()=>document.removeEventListener('click',onClick,true);},[]);
  if(!measurementId)return null;
  return <><Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive"/><Script id="google-analytics" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};window.gtag('js',new Date());window.gtag('config','${measurementId}',{send_page_view:true});`}</Script></>;
}
declare global {interface Window {gtag?: (...args:unknown[])=>void;dataLayer?:unknown[]}}
