import type {RainMapCoverage} from '@/lib/weather/types';

type CoverageState=RainMapCoverage['state'];
const pixels=new WeakMap<HTMLImageElement,ImageData>();

// Describes the rendered image, not ground conditions or rain intensity.
export function readRainMapCoverage(layer:HTMLElement,viewport:DOMRect):CoverageState{
  if(viewport.width<=0||viewport.height<=0)return 'unreadable';
  let seen=false,incomplete=false,unreadable=false;
  const areas:{left:number;right:number;top:number;bottom:number}[]=[];
  for(const image of layer.querySelectorAll<HTMLImageElement>('img.leaflet-tile')){
    const box=image.getBoundingClientRect();
    const left=Math.max(box.left,viewport.left),right=Math.min(box.right,viewport.right);
    const top=Math.max(box.top,viewport.top),bottom=Math.min(box.bottom,viewport.bottom);
    if(right<=left||bottom<=top||box.width<=0||box.height<=0)continue;
    seen=true;
    if(!image.complete||!image.naturalWidth){incomplete=true;continue;}
    // The proxy returns a 1px placeholder outside its supported extent.
    if(image.naturalWidth<2||image.naturalHeight<2){unreadable=true;continue;}
    try{
      let data=pixels.get(image);
      if(!data){
        const canvas=document.createElement('canvas');
        canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        if(!context){unreadable=true;continue;}
        context.drawImage(image,0,0);
        data=context.getImageData(0,0,canvas.width,canvas.height);pixels.set(image,data);
      }
      const x0=Math.max(0,Math.floor((left-box.left)/box.width*data.width));
      const x1=Math.min(data.width,Math.ceil((right-box.left)/box.width*data.width));
      const y0=Math.max(0,Math.floor((top-box.top)/box.height*data.height));
      const y1=Math.min(data.height,Math.ceil((bottom-box.top)/box.height*data.height));
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(data.data[(y*data.width+x)*4+3]>0)return 'painted';
      areas.push({left,right,top,bottom});
    }catch{unreadable=true;}
  }
  if(!seen||unreadable)return 'unreadable';
  if(incomplete)return 'loading';
  // Tile containers may retain overlapping zoom levels or have gaps while moving.
  // Only describe an empty image when loaded tiles cover the entire viewport.
  const edges=[...new Set([viewport.left,viewport.right,...areas.flatMap(area=>[area.left,area.right])])].sort((a,b)=>a-b);
  for(let i=1;i<edges.length;i++){
    let coveredTo=viewport.top;
    const column=areas.filter(area=>area.left<=edges[i-1]&&area.right>=edges[i]).sort((a,b)=>a.top-b.top);
    for(const area of column){if(area.top>coveredTo)return 'unreadable';coveredTo=Math.max(coveredTo,area.bottom);}
    if(coveredTo<viewport.bottom)return 'unreadable';
  }
  return 'empty';
}
