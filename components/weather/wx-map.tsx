'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {Camera,Position} from '@/lib/catalog';
import type {CameraHealthMap} from '@/lib/camera-health';
import type {RainFrame,RainMapCoverage,WeatherAlert} from '@/lib/weather/types';
import {inJombang,jombangBoundary,JOMBANG_CENTER} from '@/lib/weather/regions';
import {MAP_TILE_URL} from '@/lib/map-tiles';
import {readRainMapCoverage} from './rain-map-coverage';

type RainLayer={layer:Leaflet.TileLayer;loaded:boolean;failed:boolean};
type Props={cameras:Camera[];showCameras:boolean;point:Position;health:CameraHealthMap;alerts:WeatherAlert[];frames:RainFrame[];frame:RainFrame|null;rainEnabled:boolean;preload:boolean;opacity:number;desktop:boolean;reset:number;retry:number;onPoint:(point:Position)=>void;onCamera:(camera:Camera)=>void;onFrameStatus:(id:string,status:'ready'|'error')=>void;onRainCoverage:(coverage:RainMapCoverage)=>void;onReady:()=>void;onLoadProgress:(value:number)=>void};
export default function WxMap(props:Props){
  const container=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null);
  const layers=useRef(new Map<string,RainLayer>()),displayed=useRef('');
  const latest=useRef(props);latest.current=props;
  const [ready,setReady]=useState(false),[message,setMessage]=useState('');
  const reportCoverage=useCallback(()=>{
    const {frame,rainEnabled,onRainCoverage}=latest.current;
    if(!frame||!rainEnabled||!container.current)return;
    const entry=layers.current.get(frame.id),element=entry?.layer.getContainer();
    const state=!entry?.loaded?'loading':entry.failed||!element?'unreadable':readRainMapCoverage(element,container.current.getBoundingClientRect());
    onRainCoverage({frameId:frame.id,state});
  },[]);
  useEffect(()=>{
    let disposed=false;let instance:Leaflet.Map|null=null;let observer:ResizeObserver|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!container.current)return;
      instance=L.map(container.current,{center:[JOMBANG_CENTER.lat,JOMBANG_CENTER.lng],zoom:10,zoomControl:false,attributionControl:true,scrollWheelZoom:true,fadeAnimation:false,zoomAnimation:true});map.current=instance;
      instance.createPane('wxRain').style.zIndex='350';
      instance.getPane('wxRain')!.style.pointerEvents='none';
      latest.current.onLoadProgress(20);
      const tiles=L.tileLayer(MAP_TILE_URL,{className:'wx-base-tiles',maxZoom:19,keepBuffer:1,updateWhenIdle:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
      let started=0,settled=0,completed=false;
      const tileSettled=()=>{settled++;if(!disposed&&!completed)latest.current.onLoadProgress(20+Math.floor(75*Math.min(1,settled/Math.max(1,started))));};
      tiles.on('tileloadstart',()=>{started++;});tiles.on('tileload',tileSettled);
      tiles.once('load',()=>{if(disposed)return;completed=true;latest.current.onLoadProgress(100);latest.current.onReady();});
      tiles.on('tileerror',()=>{tileSettled();if(!disposed)setMessage('Sebagian peta belum termuat. Informasi cuaca tetap dapat dibuka.');});tiles.addTo(instance);
      L.polygon(jombangBoundary.map(p=>L.latLng(p.lat,p.lng)),{color:'#1e8864',weight:2,fill:false,interactive:false}).addTo(instance);
      L.control.zoom({position:'topright',zoomInTitle:'Perbesar peta',zoomOutTitle:'Perkecil peta'}).addTo(instance);
      const small=window.matchMedia('(max-width:899px)').matches;
      instance.fitBounds(L.latLngBounds(jombangBoundary.map(p=>L.latLng(p.lat,p.lng))),{paddingTopLeft:small?[24,110]:[390,115],paddingBottomRight:small?[24,window.innerHeight*.4]:[60,130],animate:false});
      instance.on('click',event=>{const point={lat:event.latlng.lat,lng:event.latlng.lng};if(inJombang(point)){setMessage('');latest.current.onPoint(point);}else setMessage('Pilih titik di dalam batas Kabupaten Jombang.');});
      instance.on('movestart',()=>{const {frame,rainEnabled,onRainCoverage}=latest.current;if(frame&&rainEnabled)onRainCoverage({frameId:frame.id,state:'loading'});});
      instance.on('moveend',reportCoverage);
      observer=new ResizeObserver(()=>{instance?.invalidateSize({pan:false});reportCoverage();});observer.observe(container.current);
      setReady(true);
    }).catch(()=>{if(!disposed){setMessage('Peta belum dapat dimuat. Pilihan lokasi dan prakiraan tetap tersedia.');latest.current.onLoadProgress(100);latest.current.onReady();}});
    return()=>{disposed=true;observer?.disconnect();instance?.remove();map.current=null;layers.current.clear();displayed.current='';};
  },[reportCoverage]);
  useEffect(()=>{
    if(!ready||!map.current)return;let disposed=false;let group:Leaflet.LayerGroup|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;group=L.layerGroup().addTo(map.current);
      const svg='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="12" height="12" rx="3"/><path d="m15 10 6-3v10l-6-3"/></svg>';
      for(const camera of props.showCameras?props.cameras:[]){
        if(!camera.position||!['source','verified'].includes(camera.positionStatus)||!inJombang(camera.position))continue;
        const unavailable=props.health[camera.id]?.status==='unavailable';
        const icon=L.divIcon({className:'wx-camera-marker',html:`<span ${unavailable?'data-unavailable="true"':''}>${svg}</span>`,iconSize:[36,40],iconAnchor:[18,35]});
        const marker=L.marker([camera.position.lat,camera.position.lng],{icon,title:camera.name,alt:`CCTV ${camera.name}`,keyboard:true});
        const label=document.createElement('span');label.textContent=camera.name;marker.bindTooltip(label,{direction:'top'});marker.on('click',()=>latest.current.onCamera(camera));marker.addTo(group);
      }
      for(const alert of props.alerts){
        if(Date.parse(alert.expiresAt)<=Date.now())continue;
        for(const ring of alert.polygons)L.polygon(ring.map(p=>L.latLng(p.lat,p.lng)),{color:'#ce823b',weight:1.5,fillOpacity:.09,interactive:false,dashArray:'5 5'}).addTo(group);
      }
    });
    return()=>{disposed=true;group?.remove();};
  },[ready,props.cameras,props.showCameras,props.health,props.alerts]);
  useEffect(()=>{
    if(!ready||!map.current)return;let disposed=false;let marker:Leaflet.CircleMarker|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;
      marker=L.circleMarker([props.point.lat,props.point.lng],{radius:10,color:'#fff',weight:3,fillColor:'#aa4148',fillOpacity:1,interactive:false}).addTo(map.current);
      const zoom=map.current.getZoom(),projected=map.current.project([props.point.lat,props.point.lng],zoom);
      const size=map.current.getSize(),workspace=container.current?.closest('.wx-workspace');
      const viewport=workspace?.querySelector('.wx-sheet-viewport')?.getBoundingClientRect();
      const top=(workspace?.querySelector('.wx-alert-pill')?.getBoundingClientRect().bottom||190)+20;
      const bottom=viewport?viewport.bottom-viewport.height*.52:size.y-240;
      const offset=L.point(latest.current.desktop?175:0,latest.current.desktop?0:(top+bottom)/2-size.y/2);
      map.current.stop();map.current.panTo(map.current.unproject(projected.subtract(offset),zoom),{animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,duration:.25});
    });
    return()=>{disposed=true;marker?.remove();};
  },[ready,props.point,props.reset]);
  useEffect(()=>{
    if(!ready||!map.current||!props.frame)return;
    if(!props.rainEnabled){for(const entry of layers.current.values())entry.layer.setOpacity(0);return;}
    let disposed=false;
    void import('leaflet').then(L=>{
      if(disposed||!map.current||!latest.current.frame)return;
      const sequence=props.frames.filter(frame=>frame.kind===props.frame!.kind);
      const index=sequence.findIndex(frame=>frame.id===props.frame!.id);
      const wanted=(props.preload?[props.frame,sequence[(index+1)%sequence.length],sequence[(index+2)%sequence.length],sequence[(index-1+sequence.length)%sequence.length]]:[props.frame]).filter((frame):frame is RainFrame=>!!frame);
      const activate=(frame:RainFrame,entry:RainLayer)=>{
        if(latest.current.frame?.id!==frame.id||!latest.current.rainEnabled)return;
        if(entry.failed){latest.current.onFrameStatus(frame.id,'error');return;}
        for(const [id,item] of layers.current)item.layer.setOpacity(id===frame.id?latest.current.opacity:0);
        entry.layer.bringToFront();displayed.current=frame.id;latest.current.onFrameStatus(frame.id,'ready');reportCoverage();
      };
      for(const frame of wanted){
        const existing=layers.current.get(frame.id);if(existing){if(existing.loaded)activate(frame,existing);continue;}
        const layer=L.tileLayer(frame.tileUrl,{pane:'wxRain',className:'wx-rain-tiles',tileSize:256,minNativeZoom:5,maxNativeZoom:8,maxZoom:19,opacity:0,keepBuffer:0,updateWhenIdle:true,updateWhenZooming:false,attribution:'<a href="https://librewxr.net/" target="_blank" rel="noopener">LibreWXR</a> / NOAA / Open-Meteo'});
        const entry:RainLayer={layer,loaded:false,failed:false};layers.current.set(frame.id,entry);
        layer.on('loading',()=>{entry.failed=false;entry.loaded=false;if(latest.current.frame?.id===frame.id)reportCoverage();});layer.on('tileerror',()=>{entry.failed=true;});
        layer.on('load',()=>{entry.loaded=true;activate(frame,entry);});layer.addTo(map.current);
      }
      const keep=new Set([...wanted.map(frame=>frame.id),displayed.current]);
      for(const [id,entry] of layers.current)if(!keep.has(id)){entry.layer.remove();layers.current.delete(id);}
    });
    return()=>{disposed=true;};
  },[ready,props.frame,props.frames,props.rainEnabled,props.preload,props.retry,reportCoverage]);
  useEffect(()=>{for(const [id,entry] of layers.current)entry.layer.setOpacity(props.rainEnabled&&id===displayed.current?props.opacity:0);},[props.opacity,props.rainEnabled]);
  useEffect(()=>{if(!props.retry)return;for(const entry of layers.current.values())entry.layer.redraw();},[props.retry]);
  return <div className="wx-map-host"><div ref={container} className="wx-map-canvas" role="region" aria-label="Peta cuaca Jombang. Sentuh lokasi di dalam batas wilayah untuk melihat prakiraan, atau gunakan tombol Cari lokasi."/>{message&&<div className="wx-map-message" role="status">{message}<button type="button" aria-label="Tutup pesan peta" onClick={()=>setMessage('')}>×</button></div>}</div>;
}
