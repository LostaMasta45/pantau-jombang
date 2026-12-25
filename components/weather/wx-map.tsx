'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {Position} from '@/lib/catalog';
import type {RainFrame,RainMapCoverage,WeatherAlert} from '@/lib/weather/types';
import {inJombang,jombangBoundary,JOMBANG_CENTER} from '@/lib/weather/regions';
import {MAP_TILE_URL} from '@/lib/map-tiles';
import {readRainMapCoverage} from './rain-map-coverage';
import type {LocationFix} from './use-current-location';
import {RAIN_MAX_NATIVE_ZOOM} from '@/lib/weather/rain-palette';

type RainLayer={layer:Leaflet.TileLayer;loaded:boolean;failed:boolean};
type Props={
  point:Position;
  deviceLocation:(LocationFix&{fresh:boolean})|null;
  alerts:WeatherAlert[];
  frames:RainFrame[];
  frame:RainFrame|null;
  rainEnabled:boolean;
  preload:boolean;
  opacity:number;
  desktop:boolean;
  reset:number;
  retry:number;
  onPoint:(point:Position)=>void;
  onFrameStatus:(id:string,status:'ready'|'error')=>void;
  onRainCoverage:(coverage:RainMapCoverage)=>void;
  onReady:()=>void;
  onLoadProgress:(value:number)=>void;
};

export default function WxMap(props:Props){
  const gpsFocus=useRef({active:false,accuracy:Infinity,reset:props.reset});
  const container=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null);
  const layers=useRef(new Map<string,RainLayer>()),displayed=useRef(''),outgoing=useRef('');
  const latest=useRef(props);latest.current=props;
  const [ready,setReady]=useState(false),[message,setMessage]=useState('');
  const [baseLoading,setBaseLoading]=useState(true),[baseFailed,setBaseFailed]=useState(false),[baseAttempt,setBaseAttempt]=useState(0);

  const reportCoverage=useCallback(()=>{
    const {frame,rainEnabled,onRainCoverage}=latest.current;
    if(!frame||!rainEnabled||!container.current)return;
    const entry=layers.current.get(frame.id),element=entry?.layer.getContainer();
    const state=!entry?.loaded?'loading':entry.failed||!element?'unreadable':readRainMapCoverage(element,container.current.getBoundingClientRect());
    onRainCoverage({frameId:frame.id,state});
  },[]);

  useEffect(()=>{
    let disposed=false;let instance:Leaflet.Map|null=null;let observer:ResizeObserver|undefined;
    setBaseLoading(true);setBaseFailed(false);setReady(false);
    const baseTimeout=setTimeout(()=>{if(!disposed){setBaseLoading(false);setBaseFailed(true);setMessage('Peta belum selesai dimuat. Prakiraan tetap dapat dibuka.');}},19000);
    void import('leaflet').then(L=>{
      if(disposed||!container.current)return;
      instance=L.map(container.current,{center:[JOMBANG_CENTER.lat,JOMBANG_CENTER.lng],zoom:10,zoomControl:false,attributionControl:true,scrollWheelZoom:true,fadeAnimation:false,zoomAnimation:true});
      map.current=instance;
      instance.createPane('wxRain').style.zIndex='350';
      instance.getPane('wxRain')!.style.pointerEvents='none';
      const focusPane=instance.createPane('wxFocus');
      focusPane.style.zIndex='450';focusPane.style.pointerEvents='none';
      const boundary=jombangBoundary.map(p=>L.latLng(p.lat,p.lng));
      L.polygon([
        [[85,-360],[85,360],[-85,360],[-85,-360]],
        boundary,
      ],{pane:'wxFocus',fillColor:'#000',fillOpacity:.28,fillRule:'evenodd',stroke:false,smoothFactor:0,interactive:false,className:'wx-region-shade'}).addTo(instance);
      latest.current.onLoadProgress(20);
      const tiles=L.tileLayer(MAP_TILE_URL,{className:'wx-base-tiles',maxZoom:19,keepBuffer:1,updateWhenIdle:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
      let started=0,settled=0,completed=false;
      const tileSettled=()=>{settled++;if(!disposed&&!completed)latest.current.onLoadProgress(20+Math.floor(75*Math.min(1,settled/Math.max(1,started))));};
      tiles.on('tileloadstart',event=>{started++;const tile=event.tile as HTMLImageElement;tile.decoding='async';tile.fetchPriority='high';});
      tiles.on('tileload',tileSettled);
      tiles.once('load',()=>{if(disposed)return;completed=true;clearTimeout(baseTimeout);setBaseLoading(false);latest.current.onLoadProgress(100);latest.current.onReady();});
      tiles.on('tileerror',()=>{tileSettled();if(!disposed){setBaseFailed(true);setMessage('Sebagian peta belum termuat. Informasi cuaca tetap dapat dibuka.');}});
      tiles.addTo(instance);
      L.polygon(boundary,{pane:'wxFocus',color:'#1e8864',weight:2,fill:false,smoothFactor:0,interactive:false,className:'wx-region-boundary'}).addTo(instance);
      const zoom=L.control.zoom({position:'topright',zoomInTitle:'Perbesar peta',zoomOutTitle:'Perkecil peta'}).addTo(instance);
      const zoomSlot=container.current.closest('.wx-map-stage')?.querySelector('.wx-map-zoom');
      const zoomElement=zoom.getContainer();if(zoomSlot&&zoomElement)zoomSlot.append(zoomElement);
      const small=window.matchMedia('(max-width:899px)').matches;
      instance.fitBounds(L.latLngBounds(jombangBoundary.map(p=>L.latLng(p.lat,p.lng))),{paddingTopLeft:[24,24],paddingBottomRight:small?[64,172]:[64,116],animate:false});
      instance.on('click',event=>{const point={lat:event.latlng.lat,lng:event.latlng.lng};if(inJombang(point)){setMessage('');latest.current.onPoint(point);}else setMessage('Pilih titik di dalam batas Kabupaten Jombang.');});
      instance.on('movestart',()=>{const {frame,rainEnabled,onRainCoverage}=latest.current;if(frame&&rainEnabled)onRainCoverage({frameId:frame.id,state:'loading'});});
      instance.on('moveend',reportCoverage);
      observer=new ResizeObserver(()=>{instance?.invalidateSize({pan:true,animate:false,debounceMoveend:true});reportCoverage();});
      observer.observe(container.current);
      setReady(true);
    }).catch(()=>{if(!disposed){clearTimeout(baseTimeout);setBaseFailed(true);setBaseLoading(false);setMessage('Peta belum dapat dimuat. Pilihan lokasi dan prakiraan tetap tersedia.');latest.current.onLoadProgress(100);latest.current.onReady();}});
    return()=>{disposed=true;clearTimeout(baseTimeout);observer?.disconnect();instance?.remove();map.current=null;layers.current.clear();displayed.current='';outgoing.current='';};
  },[reportCoverage,baseAttempt]);

  useEffect(()=>{
    if(!ready||!map.current)return;let disposed=false;let group:Leaflet.LayerGroup|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;group=L.layerGroup().addTo(map.current);
      for(const alert of props.alerts){
        if(Date.parse(alert.expiresAt)<=Date.now())continue;
        for(const ring of alert.polygons){
          L.polygon(ring.map(p=>L.latLng(p.lat,p.lng)),{color:'#ea580c',weight:2,fillColor:'#f97316',fillOpacity:.13,interactive:false,dashArray:'6 5'}).addTo(group);
        }
      }
    });
    return()=>{disposed=true;group?.remove();};
  },[ready,props.alerts]);

  useEffect(()=>{
    if(!ready||!map.current)return;let disposed=false;let marker:Leaflet.CircleMarker|undefined;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;
      const fix=latest.current.deviceLocation;
      const deviceSelected=!!fix&&fix.fresh&&Math.abs(fix.lat-props.point.lat)<.00002&&Math.abs(fix.lng-props.point.lng)<.00002;
      if(!deviceSelected){
        marker=L.circleMarker([props.point.lat,props.point.lng],{radius:10,color:'#fff',weight:3,fillColor:'#aa4148',fillOpacity:1,interactive:false}).addTo(map.current);
      }
      const focus=deviceSelected&&(!gpsFocus.current.active||fix.accuracy<gpsFocus.current.accuracy/2||props.reset!==gpsFocus.current.reset);
      let zoom=map.current.getZoom();
      if(focus){
        const radius=Math.max(45,fix.accuracy),pixels=Math.max(120,Math.min(map.current.getSize().x,map.current.getSize().y)*.52);
        zoom=Math.max(11,Math.min(16,Math.floor(Math.log2(156543.03*Math.cos(fix.lat*Math.PI/180)*pixels/(2*radius)))));
      }
      gpsFocus.current={active:deviceSelected,accuracy:deviceSelected?fix.accuracy:Infinity,reset:props.reset};
      const projected=map.current.project([props.point.lat,props.point.lng],zoom);
      const size=map.current.getSize(),workspace=container.current?.closest('.wx-workspace');
      const mapBounds=container.current?.getBoundingClientRect();
      const sheet=workspace?.querySelector('.wx-sheet')?.getBoundingClientRect();
      const availableHeight=!latest.current.desktop&&mapBounds&&sheet?Math.max(0,Math.min(size.y,sheet.top-mapBounds.top)):size.y;
      const offset=L.point(0,(availableHeight-size.y)/2);
      map.current.stop();
      map.current.setView(map.current.unproject(projected.subtract(offset),zoom),zoom,{animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,duration:.25});
    });
    return()=>{disposed=true;marker?.remove();};
  },[ready,props.point,props.reset,props.deviceLocation?.accuracy,!!props.deviceLocation]);

  useEffect(()=>{
    if(!ready||!map.current||!props.deviceLocation)return;
    let disposed=false;let group:Leaflet.LayerGroup|undefined;
    const fix=props.deviceLocation;
    void import('leaflet').then(L=>{
      if(disposed||!map.current)return;
      group=L.layerGroup().addTo(map.current);
      L.circle([fix.lat,fix.lng],{radius:fix.accuracy,color:'#1d6ee0',weight:1.5,fillColor:'#2175d9',fillOpacity:fix.fresh ? .12 : .04,dashArray:fix.fresh?undefined:'5 5',interactive:false,className:'wx-gps-accuracy'}).addTo(group);
      L.circleMarker([fix.lat,fix.lng],{radius:8,color:'#fff',weight:3,fillColor:'#1d6ee0',fillOpacity:fix.fresh?1:.45,interactive:false,className:'wx-gps-marker'}).addTo(group);
    });
    return()=>{disposed=true;group?.remove();};
  },[ready,props.deviceLocation?.lat,props.deviceLocation?.lng,props.deviceLocation?.accuracy,props.deviceLocation?.timestamp,props.deviceLocation?.fresh]);

  useEffect(()=>{
    if(!ready||!map.current||!props.frame)return;
    if(!props.rainEnabled){for(const entry of layers.current.values())entry.layer.setOpacity(0);return;}
    let disposed=false;
    void import('leaflet').then(L=>{
      if(disposed||!map.current||!latest.current.frame)return;
      const sequence=props.frames.filter(frame=>frame.kind===props.frame!.kind);
      const index=sequence.findIndex(frame=>frame.id===props.frame!.id);
      const wanted=(props.preload?[props.frame,sequence[(index+1)%sequence.length],sequence[(index+2)%sequence.length],sequence[(index-1+sequence.length)%sequence.length]]:[props.frame,sequence[(index+1)%sequence.length]]).filter((frame):frame is RainFrame=>!!frame);
      const activate=(frame:RainFrame,entry:RainLayer)=>{
        if(latest.current.frame?.id!==frame.id||!latest.current.rainEnabled)return;
        if(entry.failed){latest.current.onFrameStatus(frame.id,'error');return;}
        if(displayed.current!==frame.id)outgoing.current=displayed.current;
        for(const [id,item] of layers.current)item.layer.setOpacity(id===frame.id?latest.current.opacity:0);
        entry.layer.bringToFront();displayed.current=frame.id;latest.current.onFrameStatus(frame.id,'ready');reportCoverage();
      };
      for(const frame of wanted){
        const existing=layers.current.get(frame.id);if(existing){if(existing.loaded)activate(frame,existing);continue;}
        const attribution=frame.source==='rainviewer'
          ?'<a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a> · Radar Cuaca Live'
          :frame.source==='librewxr'
            ?'<a href="https://librewxr.net/" target="_blank" rel="noopener">LibreWXR</a> / NOAA / Open-Meteo'
            :'<a href="https://inderaja.bmkg.go.id/" target="_blank" rel="noopener">BMKG Inderaja</a> · Himawari-9';
        const layer=L.tileLayer(frame.tileUrl,{pane:'wxRain',className:'wx-rain-tiles',tileSize:256,minNativeZoom:5,maxNativeZoom:RAIN_MAX_NATIVE_ZOOM,maxZoom:19,opacity:0,keepBuffer:0,updateWhenIdle:true,updateWhenZooming:false,attribution});
        const entry:RainLayer={layer,loaded:false,failed:false};layers.current.set(frame.id,entry);
        layer.on('loading',()=>{entry.failed=false;entry.loaded=false;if(latest.current.frame?.id===frame.id)reportCoverage();});
        layer.on('tileerror',()=>{entry.failed=true;});
        layer.on('load',()=>{entry.loaded=true;activate(frame,entry);});
        layer.addTo(map.current);
      }
      const keep=new Set([...wanted.map(frame=>frame.id),displayed.current,outgoing.current]);
      for(const [id,entry] of layers.current)if(!keep.has(id)){entry.layer.remove();layers.current.delete(id);}
    });
    return()=>{disposed=true;};
  },[ready,props.frame,props.frames,props.rainEnabled,props.preload,props.retry,reportCoverage]);

  useEffect(()=>{for(const [id,entry] of layers.current)entry.layer.setOpacity(props.rainEnabled&&id===displayed.current?props.opacity:0);},[props.opacity,props.rainEnabled]);
  useEffect(()=>{if(!props.retry)return;for(const entry of layers.current.values())entry.layer.redraw();},[props.retry]);

  return <div className="wx-map-host">
    <div ref={container} className="wx-map-canvas" role="region" aria-label="Peta cuaca Jombang. Sentuh lokasi di dalam batas wilayah untuk melihat prakiraan, atau gunakan tombol Lokasiku."/>
    {baseLoading&&!message&&<div className="wx-map-message" role="status">Memuat peta…</div>}
    {message&&<div className="wx-map-message" role="status"><span>{message}</span>{baseFailed&&<button type="button" onClick={()=>{setMessage('');setBaseAttempt(value=>value+1);}}>Coba lagi</button>}<button type="button" aria-label="Tutup pesan peta" onClick={()=>setMessage('')}>×</button></div>}
  </div>;
}
