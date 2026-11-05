'use client';
import {useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {Camera,Position} from '@/lib/catalog';
import type {CameraHealthMap} from '@/lib/camera-health';
import type {WeatherAlert} from '@/lib/weather/types';
import {inJombang,jombangBoundary,JOMBANG_CENTER} from '@/lib/weather/regions';
import {MAP_TILE_URL} from '@/lib/map-tiles';

export default function WeatherMap({cameras,point,health,alerts,chosenAlert,onPoint,onCamera}:{cameras:Camera[];point:Position|null;health:CameraHealthMap;alerts:WeatherAlert[];chosenAlert:string|null;onPoint:(point:Position)=>void;onCamera:(camera:Camera)=>void}){
  const container=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null);
  const [ready,setReady]=useState(false),[message,setMessage]=useState('');
  const handlers=useRef({onPoint,onCamera});handlers.current={onPoint,onCamera};
  useEffect(()=>{
    let disposed=false;let instance:Leaflet.Map|null=null;let observer:ResizeObserver|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!container.current)return;
      instance=L.map(container.current,{center:[JOMBANG_CENTER.lat,JOMBANG_CENTER.lng],zoom:10,scrollWheelZoom:false});
      map.current=instance;
      const tiles=L.tileLayer(MAP_TILE_URL,{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',keepBuffer:1,updateWhenIdle:true});
      tiles.on('tileerror',()=>setMessage('Sebagian peta belum termuat. Pilihan desa dan daftar CCTV tetap tersedia.'));
      tiles.on('load',()=>setMessage(''));tiles.addTo(instance);
      L.polygon(jombangBoundary.map(p=>L.latLng(p.lat,p.lng)),{color:'#167252',weight:2,fillOpacity:.035,interactive:false}).addTo(instance);
      L.control.scale({imperial:false}).addTo(instance);
      instance.fitBounds(L.latLngBounds(jombangBoundary.map(p=>L.latLng(p.lat,p.lng))),{padding:[20,20],animate:false});
      instance.on('click',event=>{const chosen={lat:event.latlng.lat,lng:event.latlng.lng};if(inJombang(chosen)){setMessage('');handlers.current.onPoint(chosen);}else setMessage('Pilih titik di dalam garis batas Kabupaten Jombang.');});
      observer=new ResizeObserver(()=>instance?.invalidateSize({pan:false}));observer.observe(container.current);
      setReady(true);
    }).catch(()=>{if(!disposed)setMessage('Peta belum dapat dimuat. Pilih desa atau kamera melalui daftar.');});
    return()=>{disposed=true;observer?.disconnect();instance?.remove();map.current=null;};
  },[]);
  useEffect(()=>{
    if(!ready||!map.current)return;
    let disposed=false;let layer:Leaflet.LayerGroup|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;layer=L.layerGroup().addTo(map.current);
      for(const camera of cameras){
        if(!camera.position||!['source','verified'].includes(camera.positionStatus)||!inJombang(camera.position))continue;
        const unavailable=health[camera.id]?.status==='unavailable';
        const icon=L.divIcon({className:'weather-camera-marker',html:`<span aria-hidden="true">${unavailable?'×':'●'}</span>`,iconSize:[32,32],iconAnchor:[16,16]});
        const marker=L.marker([camera.position.lat,camera.position.lng],{icon,title:camera.name,alt:`CCTV ${camera.name}`,keyboard:true});
        const label=document.createElement('span');label.textContent=camera.name;marker.bindTooltip(label);
        marker.on('click',()=>handlers.current.onCamera(camera));marker.addTo(layer);
      }
      const now=Date.now();
      for(const alert of alerts){
        if(Date.parse(alert.expiresAt)<=now)continue;
        for(const ring of alert.polygons)L.polygon(ring.map(p=>L.latLng(p.lat,p.lng)),{color:'#b65e28',fillOpacity:alert.id===chosenAlert?0.18:0.08,weight:alert.id===chosenAlert?3:1,interactive:false}).addTo(layer);
      }
    });
    return()=>{disposed=true;layer?.remove();};
  },[ready,cameras,health,alerts,chosenAlert]);
  useEffect(()=>{
    if(!ready||!map.current||!point)return;
    let disposed=false;let marker:Leaflet.CircleMarker|undefined;
    void import('leaflet').then(L=>{if(disposed||!map.current)return;marker=L.circleMarker([point.lat,point.lng],{radius:10,color:'#fff',weight:3,fillColor:'#b74447',fillOpacity:1}).addTo(map.current);map.current.panTo([point.lat,point.lng],{animate:false});});
    return()=>{disposed=true;marker?.remove();};
  },[ready,point]);
  useEffect(()=>{
    const alert=alerts.find(item=>item.id===chosenAlert);if(!ready||!map.current||!alert?.polygons.length)return;
    const positions=alert.polygons.flat().filter(inJombang);if(!positions.length)return;
    void import('leaflet').then(L=>{map.current?.fitBounds(L.latLngBounds(positions.map(p=>L.latLng(p.lat,p.lng))),{padding:[30,30],maxZoom:12,animate:false});});
  },[ready,chosenAlert,alerts]);
  return <div className="weather-map"><div ref={container} className="weather-map-canvas" role="region" aria-label="Peta cuaca dan CCTV Kabupaten Jombang. Pilihan desa dan kamera juga tersedia di panel."/>{message&&<p className="weather-map-message" role="status">{message}</p>}<p className="weather-map-caption">Garis hijau: batas Jombang · Jingga: wilayah peringatan BMKG · Titik: CCTV</p></div>;
}
