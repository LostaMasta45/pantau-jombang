'use client';

import {useSyncExternalStore} from 'react';
import {useMobileNavigationDestination} from './mobile-nav';
import {MapLoading} from './map-loading';

const subscribe=(notify:()=>void)=>{window.addEventListener('popstate',notify);return()=>window.removeEventListener('popstate',notify);};
const readSearch=()=>window.location.search;
const serverSearch=()=>null;

export function ExplorerRouteLoading(){
  const destination=useMobileNavigationDestination();
  const search=useSyncExternalStore(subscribe,readSearch,serverSearch);
  const params=new URLSearchParams(search??'');
  const tab=destination??(search===null?null:params.get('favorites')==='1'?'favorites':params.get('view')==='list'?'list':'map');
  // Favorites and the camera list do not wait for Leaflet or its entry animation.
  return tab==='map'?<MapLoading/>:null;
}
