import type {Position} from '@/lib/catalog';
import {MAP_TILE_URL} from '@/lib/map-tiles';

const EMPTY_PIXEL='data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const DEFAULT_CENTER={lat:-7.5461,lng:112.2331};
const ZOOM=12;

// Show the actual initial map before hydration. These are the same URLs/coordinates
// Leaflet uses, so it reuses the images when it attaches the interactive map.
export function MapInitialView({position}:{position?:Position|null}){
  const center=position??DEFAULT_CENTER;
  const scale=256*2**ZOOM;
  const sin=Math.sin(center.lat*Math.PI/180);
  const x=(center.lng+180)/360*scale;
  const y=(.5-Math.log((1+sin)/(1-sin))/(4*Math.PI))*scale;
  const tileX=Math.floor(x/256);const tileY=Math.floor(y/256);
  const tiles=[];
  for(let row=-3;row<=3;row++)for(let column=-2;column<=2;column++){
    const tx=tileX+column;const ty=tileY+row;
    const left=tx*256-x;const top=ty*256-y;
    const minWidth=Math.ceil(2*Math.max(0,left,-left-256));
    // The mobile chrome takes at most 200px. Only request tiles guaranteed
    // to intersect the map; off-screen sources stay on an inline empty pixel.
    const minHeight=Math.ceil(2*Math.max(0,top,-top-256)+200);
    if(minWidth>=900)continue;
    const url=MAP_TILE_URL.replace('{z}',String(ZOOM)).replace('{x}',String(tx)).replace('{y}',String(ty)).replace('{s}','a').replace('{r}','');
    tiles.push(<picture key={`${tx}:${ty}`}><source media={`(max-width:899px) and (min-width:${minWidth}px) and (min-height:${minHeight}px)`} srcSet={url}/><img src={EMPTY_PIXEL} alt="" width={256} height={256} decoding="async" fetchPriority="high" style={{left:`calc(50% + ${left}px)`,top:`calc(50% + ${top}px)`}}/></picture>);
  }
  return <div className="map-initial-view" aria-hidden="true">{tiles}<span className="map-initial-attribution">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors</span></div>;
}
