'use client';
import {useEffect,useRef,useState,memo} from 'react';
import type * as Leaflet from 'leaflet';
import {CloudRain,Expand,LoaderCircle,LocateFixed,MapPin,TriangleAlert} from 'lucide-react';
import {Button} from '@/components/ui/button';
import type {Camera} from '@/lib/catalog';
import {healthProblem,healthLabel,type CameraHealthMap} from '@/lib/camera-health';
import {MapInitialView} from './map-initial-view';
import {CameraClusterDialog} from './camera-cluster-dialog';
import {MAP_TILE_URL} from '@/lib/map-tiles';

// Preload the map chunk during SSR without running Leaflet's DOM code on the server.
const L:typeof Leaflet|null=typeof window==='undefined'?null:require('leaflet');
if(typeof window!=='undefined')require('leaflet.markercluster');

const iconSvg='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3"/></svg>';
const colors:Record<string,string>={'Perbatasan':'border','Persimpangan':'junction','Jalan Perkotaan':'road','Area Publik':'public'};
const makeIcon=(camera:Camera,active=false,unavailable=false,problem=false)=>L!.divIcon({className:`camera-marker-wrapper ${unavailable?'has-unavailable':''} ${problem?'has-problem':''}`,html:`<span class="map-camera-icon ${colors[camera.category]||'public'} ${active?'selected':''} ${unavailable?'is-unavailable':''}">${iconSvg}<span class="marker-stem"></span>${unavailable?'<span class="marker-unavailable-badge" aria-hidden="true">×</span>':''}</span>`,iconSize:[44,48],iconAnchor:[22,46],tooltipAnchor:[0,-44]});

function CameraMap({cameras,health,selected,onSelect,active=true,sidebarOpen=true,onReady,onViewportChange,onRadarToggle,modernMobile=false}:{cameras:Camera[];health:CameraHealthMap;selected:Camera|null;onSelect:(camera:Camera)=>void;active?:boolean;sidebarOpen?:boolean;onReady?:()=>void;onViewportChange?:(ids:number[])=>void;onRadarToggle?:()=>void;modernMobile?:boolean}){
  const container=useRef<HTMLDivElement>(null);const map=useRef<Leaflet.Map|null>(null);const cluster=useRef<Leaflet.MarkerClusterGroup|null>(null);
  const userMarker=useRef<Leaflet.Marker|null>(null);
  const markers=useRef(new Map<number,{marker:Leaflet.Marker;camera:Camera}>());const currentSelection=useRef<number|null>(null);
  const markerStates=useRef(new Map<number,string>());
  const markerCameras=useRef(new WeakMap<Leaflet.Marker,Camera>());
  const clusterTrigger=useRef<HTMLElement|null>(null);
  const clusterChoseCamera=useRef(false);
  const [clusterOpen,setClusterOpen]=useState(false);
  const [clusterSelection,setClusterSelection]=useState<{ids:number[];bounds:Leaflet.LatLngBounds}|null>(null);
  const [locating,setLocating]=useState(false);
  const [locateNote,setLocateNote]=useState('');
  const modernMobileRef=useRef(modernMobile);modernMobileRef.current=modernMobile;
  const clusterCameras=clusterSelection?cameras.filter(camera=>clusterSelection.ids.includes(camera.id)).sort((a,b)=>a.name.localeCompare(b.name,'id')):[];
  const onSelectRef=useRef(onSelect);onSelectRef.current=onSelect;
  const healthRef=useRef(health);healthRef.current=health;
  const onReadyRef=useRef(onReady);onReadyRef.current=onReady;
  const initialPosition=useRef(selected?.position);
  const padding=useRef<{topLeft:Leaflet.PointExpression;bottomRight:Leaflet.PointExpression}>({topLeft:[55,90],bottomRight:[55,70]});
  const [ready,setReady]=useState(false);const [tileError,setTileError]=useState(false);
  const [tilesReady,setTilesReady]=useState(false);
  useEffect(()=>{
    if(!container.current||!L)return;
    const small=window.matchMedia('(max-width:899px)').matches;
    const position=initialPosition.current;
    const instance=L.map(container.current,{center:position?[position.lat,position.lng]:[-7.5461,112.2331],zoom:12,zoomControl:false,attributionControl:true,preferCanvas:true,fadeAnimation:!small});map.current=instance;
    const tiles=L.tileLayer(MAP_TILE_URL,{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',keepBuffer:modernMobileRef.current?2:small?0:2,updateWhenIdle:!modernMobileRef.current,updateWhenZooming:false});
    tiles.once('load',()=>{setTilesReady(true);onReadyRef.current?.();});
    tiles.on('tileloadstart',event=>{const tile=event.tile as HTMLImageElement;tile.decoding='async';tile.fetchPriority='high';});
    tiles.addTo(instance);
    let failures=0;tiles.on('tileerror',()=>{failures++;if(failures>=3){setTileError(true);onReadyRef.current?.();}});tiles.on('tileload',()=>{failures=0;setTileError(false);});
    L.control.zoom({position:'bottomleft',zoomInTitle:'Perbesar peta',zoomOutTitle:'Perkecil peta'}).addTo(instance);
    L.control.scale({position:'bottomleft',imperial:false}).addTo(instance);
    const membersOf=(group:Leaflet.MarkerCluster)=>group.getAllChildMarkers().flatMap(marker=>{const camera=markerCameras.current.get(marker);return camera?[camera]:[];}).sort((a,b)=>a.name.localeCompare(b.name,'id'));
    cluster.current=L.markerClusterGroup({showCoverageOnHover:false,maxClusterRadius:45,zoomToBoundsOnClick:false,spiderfyOnMaxZoom:false,animate:false,iconCreateFunction:group=>{
      const members=membersOf(group);const preview=members.slice(0,4);
      const problems=members.filter(camera=>healthProblem(healthRef.current[camera.id])).length;
      const label=`${members.length} kamera, ${problems} indikasi masalah: ${preview.map(camera=>camera.name).join(', ')}${members.length>4?`, dan ${members.length-4} kamera lainnya`:''}. Pilih sudut kota.`;
      const content=document.createElement('span');content.className='cluster-count';
      const number=document.createElement('span');number.textContent=String(members.length);number.setAttribute('aria-hidden','true');content.append(number);
      const unit=document.createElement('small');unit.textContent='kamera';unit.setAttribute('aria-hidden','true');content.append(unit);
      if(problems){
        const issue=document.createElement('small');
        if(modernMobileRef.current){
          issue.className='p2-cluster-issue-badge';
          issue.textContent=String(problems);
          issue.setAttribute('aria-hidden','true');
        }else{
          issue.textContent=`! ${problems} masalah`;
        }
        content.append(issue);
      }
      const place=document.createElement('span');place.className='cluster-place';place.textContent=members[0]?`${members[0].name}${members.length>1?` +${members.length-1}`:''}`:'Pilih lokasi';place.setAttribute('aria-hidden','true');content.append(place);
      const accessible=document.createElement('span');accessible.className='sr-only';accessible.textContent=label;content.append(accessible);
      const tooltip=document.createElement('div');const heading=document.createElement('strong');heading.textContent=`${members.length} kamera di sekitar titik ini`;tooltip.append(heading);
      const list=document.createElement('ul');for(const camera of preview){const item=document.createElement('li');item.textContent=camera.name;list.append(item);}tooltip.append(list);
      if(members.length>4){const more=document.createElement('p');more.textContent=`+${members.length-4} kamera lainnya`;tooltip.append(more);}
      const hint=document.createElement('small');hint.textContent='Klik untuk memilih lokasi dan kamera';tooltip.append(hint);
      if(group.getTooltip())group.setTooltipContent(tooltip);else group.bindTooltip(tooltip,{className:'cluster-location-preview',direction:'top',offset:L.point(0,-24),opacity:1});
      group.options.title=label;group.getElement()?.setAttribute('aria-label',label);
      return L.divIcon({className:`map-cluster map-cluster-detailed ${members.some(camera=>healthProblem(healthRef.current[camera.id]))?'has-problem':''}`,html:content,iconSize:[48,48],iconAnchor:[24,24]});
    }}).addTo(instance);
    cluster.current.on('clusterclick clusterkeypress',(event:Leaflet.LeafletEvent)=>{
      const {layer,originalEvent}=event as Leaflet.LeafletEvent&{layer:Leaflet.MarkerCluster;originalEvent?:KeyboardEvent};
      if(event.type==='clusterkeypress'&&originalEvent?.key!=='Enter'&&originalEvent?.key!==' ')return;
      originalEvent?.preventDefault();
      const members=membersOf(layer);if(!members.length)return;
      layer.closeTooltip();clusterTrigger.current=layer.getElement()??null;clusterChoseCamera.current=false;
      setClusterSelection({ids:members.map(camera=>camera.id),bounds:L.latLngBounds(layer.getBounds().getSouthWest(),layer.getBounds().getNorthEast())});
      setClusterOpen(true);
    });
    let timer:ReturnType<typeof setTimeout>;
    const observer=new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(()=>instance.invalidateSize({pan:false}),100);});observer.observe(container.current);
    setReady(true);
    return()=>{clearTimeout(timer);observer.disconnect();userMarker.current?.remove();userMarker.current=null;instance.remove();map.current=null;cluster.current=null;markers.current.clear();markerStates.current.clear();markerCameras.current=new WeakMap();};
  },[]);
  useEffect(()=>{
    if(!ready||!cluster.current||!L)return;
    const layer=cluster.current;
    const visible=cameras.filter(c=>c.position);
    const ids=new Set(visible.map(camera=>camera.id));
    for(const [id,entry] of markers.current)if(!ids.has(id)&&layer.hasLayer(entry.marker))layer.removeLayer(entry.marker);
    const nextMarkers:Leaflet.Marker[]=[];
    for(const camera of visible){
      let entry=markers.current.get(camera.id);
      if(!entry){
        const status=healthRef.current[camera.id]?.status;
        const marker=L.marker([camera.position!.lat,camera.position!.lng],{icon:makeIcon(camera,camera.id===currentSelection.current,status==='unavailable'),title:camera.name,alt:camera.name,keyboard:true});
        const label=document.createElement('span');label.textContent=camera.name;marker.bindTooltip(label,{direction:'top'});
        marker.on('click',()=>onSelectRef.current(camera));entry={marker,camera};markers.current.set(camera.id,entry);
      }
      markerCameras.current.set(entry.marker,camera);
      if(!layer.hasLayer(entry.marker))nextMarkers.push(entry.marker);
    }
    layer.addLayers(nextMarkers);
  },[cameras,ready]);
  useEffect(()=>{
    const instance=map.current;if(!ready||!active||!instance||!onViewportChange)return;
    const report=()=>{const bounds=instance.getBounds();onViewportChange(cameras.filter(camera=>camera.position&&bounds.contains([camera.position.lat,camera.position.lng])).map(camera=>camera.id));};
    report();instance.on('moveend',report);
    return()=>{instance.off('moveend',report);};
  },[ready,active,cameras,onViewportChange]);
  useEffect(()=>{
    if(!ready)return;
    let changed=false;
    for(const {marker,camera} of markers.current.values()){
      const result=health[camera.id];const unavailable=result?.status==='unavailable'&&!result.stale;
      const state=`${camera.id===selected?.id}:${result?.status??'unknown'}:${result?.freshness}:${result?.stale}`;
      if(markerStates.current.get(camera.id)===state)continue;
      markerStates.current.set(camera.id,state);changed=true;
      const label=`${camera.name} — ${healthLabel(result)}`;
      marker.setIcon(makeIcon(camera,camera.id===selected?.id,unavailable,healthProblem(result)));
      const tooltip=document.createElement('span');tooltip.textContent=label;marker.setTooltipContent(tooltip);
      marker.options.title=label;marker.options.alt=label;
      const element=marker.getElement();element?.setAttribute('title',label);element?.setAttribute('aria-label',label);
    }
    if(changed)cluster.current?.refreshClusters();
  },[health,ready,cameras,selected?.id]);
  useEffect(()=>{
    if(!ready||!map.current||!active||!L)return;
    const previous=markers.current.get(currentSelection.current!);if(previous)previous.marker.setIcon(makeIcon(previous.camera,false,healthRef.current[previous.camera.id]?.status==='unavailable'&&!healthRef.current[previous.camera.id]?.stale,healthProblem(healthRef.current[previous.camera.id])));
    currentSelection.current=selected?.id??null;
    const entry=selected?markers.current.get(selected.id):undefined;if(entry)entry.marker.setIcon(makeIcon(entry.camera,true,healthRef.current[entry.camera.id]?.status==='unavailable'&&!healthRef.current[entry.camera.id]?.stale,healthProblem(healthRef.current[entry.camera.id])));
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target=selected?.position&&cameras.some(camera=>camera.id===selected.id)?L.latLng(selected.position.lat,selected.position.lng):null;
    const reveal=(animated=false)=>{
      const element=container.current;const instance=map.current;if(!element||!instance)return;
      const small=window.matchMedia('(max-width:899px)').matches;
      const bounds=element.getBoundingClientRect();
      const detail=element.closest('.explorer-workspace')?.querySelector<HTMLElement>('.camera-detail');
      // offsetTop is the settled position, unaffected by the panel's transient drag/FLIP.
      const overlap=detail?Math.max(0,element.clientHeight-detail.offsetTop+12):0;
      const preview=small?Math.min(overlap,Math.max(0,element.clientHeight-120)):0;
      element.style.setProperty('--map-preview-height',`${preview}px`);
      const sidebar=element.closest('.explorer-workspace')?.querySelector<HTMLElement>('.explorer-sidebar');
      const discovery=small&&modernMobileRef.current?element.closest('.explorer-workspace')?.querySelector<HTMLElement>('.p2-mobile-discovery'):null;
      const discoveryInset=discovery&&discovery.offsetHeight>0?discovery.offsetHeight+24:56;
      const leftInset=!small&&sidebarOpen&&sidebar?sidebar.offsetLeft+sidebar.offsetWidth+24:55;
      const topLeft=L.point(small?48:leftInset,small?Math.max(56,discoveryInset):112);
      const bottomRight=L.point(small?48:detail?Math.min(detail.offsetWidth+40,bounds.width*.6):55,small?overlap+24:70);
      padding.current={topLeft,bottomRight};
      // A focused sheet intentionally fills the map. Reveal again when it shrinks.
      if(!target||small&&bounds.height-overlap<120)return;
      instance.panInside(target,{paddingTopLeft:topLeft,paddingBottomRight:bottomRight,animate:animated&&!reduced,duration:.24});
    };
    reveal();
    if(entry&&cluster.current?.hasLayer(entry.marker))cluster.current.zoomToShowLayer(entry.marker,()=>{
      if(currentSelection.current===selected?.id)reveal();
    });
    const observer=new ResizeObserver(()=>reveal());
    if(container.current)observer.observe(container.current);
    const detail=container.current?.closest('.explorer-workspace')?.querySelector('.camera-detail');if(detail)observer.observe(detail);
    return()=>{observer.disconnect();container.current?.style.removeProperty('--map-preview-height');};
  },[selected,ready,active,cameras,sidebarOpen]);
  useEffect(()=>{if(!locateNote)return;const timer=setTimeout(()=>setLocateNote(''),3200);return()=>clearTimeout(timer);},[locateNote]);
  const locateMe=()=>{
    if(!L||!map.current||locating)return;
    if(typeof navigator==='undefined'||!navigator.geolocation){setLocateNote('Lokasi perangkat tidak tersedia di browser ini.');return;}
    setLocating(true);setLocateNote('');
    navigator.geolocation.getCurrentPosition(pos=>{
      setLocating(false);
      const instance=map.current;if(!instance||!L)return;
      const latlng=L.latLng(pos.coords.latitude,pos.coords.longitude);
      if(userMarker.current)userMarker.current.setLatLng(latlng);
      else userMarker.current=L.marker(latlng,{interactive:false,keyboard:false,icon:L.divIcon({className:'p2-user-location-wrap',html:'<span class="p2-user-location-pulse"></span><span class="p2-user-location-dot"></span>',iconSize:[24,24],iconAnchor:[12,12]})}).addTo(instance);
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      instance.setView(latlng,Math.max(instance.getZoom(),14),{animate:!reduced});
    },error=>{
      setLocating(false);
      setLocateNote(error.code===error.PERMISSION_DENIED?'Izin lokasi ditolak. Aktifkan izin lokasi di browser untuk memakai fitur ini.':'Lokasi belum berhasil ditemukan. Coba lagi sebentar.');
    },{enableHighAccuracy:false,timeout:9000,maximumAge:60000});
  };
  const fit=()=>{if(!L)return;const positions=cameras.flatMap(c=>c.position?[L.latLng(c.position.lat,c.position.lng)]:[]);if(positions.length)map.current?.fitBounds(L.latLngBounds(positions),{paddingTopLeft:padding.current.topLeft,paddingBottomRight:padding.current.bottomRight,maxZoom:15,animate:false});};
  return <div className="map-surface">
    <CameraClusterDialog open={clusterOpen} onOpenChange={setClusterOpen} cameras={clusterCameras} health={health} compactMobile={modernMobile} onSelect={camera=>{clusterChoseCamera.current=true;onSelectRef.current(camera);}} onZoom={()=>{
      if(!map.current||!clusterSelection)return;
      map.current.fitBounds(clusterSelection.bounds,{paddingTopLeft:padding.current.topLeft,paddingBottomRight:padding.current.bottomRight,maxZoom:18,animate:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,duration:.24});
    }} onCloseAutoFocus={event=>{
      event.preventDefault();
      if(clusterChoseCamera.current){container.current?.closest('.explorer-workspace')?.querySelector<HTMLElement>('.detail-heading h2')?.focus({preventScroll:true});return;}
      const trigger=clusterTrigger.current;
      if(trigger?.isConnected)trigger.focus({preventScroll:true});else container.current?.focus({preventScroll:true});
    }}/>
    <div ref={container} className="map-canvas" role="region" aria-label="Peta lokasi kamera Jombang. Daftar kamera juga tersedia untuk navigasi keyboard.">{!tilesReady&&<MapInitialView position={initialPosition.current}/>}</div>
    <div className="map-heading"><span className="map-heading-icon"><MapPin size={17}/></span><div><strong>Jelajahi Jombang</strong><span>{cameras.filter(c=>c.position).length} lokasi di peta</span></div></div>
    <div className="map-tools">{modernMobile&&<Button variant="outline" className="p2-locate-trigger" onClick={locateMe} disabled={locating} title="Lokasi saya" aria-label="Pusatkan peta ke lokasi saya">{locating?<LoaderCircle size={17} className="spin"/>:<LocateFixed size={17}/>}<span>Lokasi saya</span></Button>}<Button variant="outline" onClick={fit} title="Lihat semua titik kamera" aria-label="Lihat semua titik kamera"><Expand size={17}/><span>Semua titik</span></Button>{onRadarToggle&&<Button variant="outline" className="weather-radar-trigger" onClick={onRadarToggle} aria-label="Radar hujan Jombang"><CloudRain size={17}/><span>Radar hujan</span></Button>}</div>
    <div className="map-legend"><span><i className="legend-public"/>Area publik</span><span><i className="legend-junction"/>Persimpangan</span><span><i className="legend-border"/>Perbatasan</span><span><i className="legend-road"/>Jalan kota</span><span><i className="legend-unavailable"/>Tidak tersedia ({cameras.filter(camera=>camera.position&&health[camera.id]?.status==='unavailable').length})</span></div>
    {(tileError||locateNote)&&<div className="map-error" role="status"><TriangleAlert size={16}/>{locateNote||'Sebagian peta belum termuat. Daftar kamera tetap bisa digunakan.'}</div>}
  </div>;
}
export default memo(CameraMap);
