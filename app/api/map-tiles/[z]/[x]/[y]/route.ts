import sharp from 'sharp';

export const runtime='nodejs';
type Tile={body:Uint8Array<ArrayBuffer>;expiresAt:number};
const cache=new Map<string,Tile>();
const pending=new Map<string,Promise<Tile>>();
const MAX_TILES=256;

async function loadTile(key:string):Promise<Tile>{
  const response=await fetch(`https://tile.openstreetmap.org/${key}.png`,{
    headers:{'User-Agent':'PantauJombang/1.0 (+https://pantaujombang.web.id)','Referer':`${process.env.NEXT_PUBLIC_SITE_URL||'https://pantaujombang.web.id'}/`},
    cache:'no-store',signal:AbortSignal.timeout(8000),
  });
  if(!response.ok)throw new Error('Map tile unavailable');
  const maxAge=Number(response.headers.get('cache-control')?.match(/(?:^|,)\s*max-age=(\d+)/i)?.[1]??604800);
  const ttl=Math.max(0,maxAge-Number(response.headers.get('age')||0));
  const body=new Uint8Array(await sharp(Buffer.from(await response.arrayBuffer()),{limitInputPixels:256*256}).webp({quality:78,effort:4}).toBuffer());
  const tile={body,expiresAt:Date.now()+ttl*1000};
  // Public raster tiles only; bound memory use and honor the upstream cache age.
  cache.delete(key);cache.set(key,tile);
  if(cache.size>MAX_TILES)cache.delete(cache.keys().next().value!);
  return tile;
}

export async function GET(_request:Request,{params}:{params:Promise<{z:string;x:string;y:string}>}){
  const {z,x,y}=await params;
  if(![z,x,y].every(value=>/^\d{1,6}$/.test(value)))return new Response(null,{status:404});
  const zoom=Number(z);const column=Number(x);const row=Number(y);
  if(zoom>19||column>=2**zoom||row>=2**zoom)return new Response(null,{status:404});
  const key=`${zoom}/${column}/${row}`;
  try{
    let tile=cache.get(key);
    if(!tile||tile.expiresAt<=Date.now()){
      let request=pending.get(key);
      if(!request){request=loadTile(key).finally(()=>pending.delete(key));pending.set(key,request);}
      tile=await request;
    }
    const ttl=Math.max(0,Math.floor((tile.expiresAt-Date.now())/1000));
    return new Response(tile.body,{headers:{'Content-Type':'image/webp','Cache-Control':`public, max-age=${ttl}, s-maxage=${ttl}`,'X-Content-Type-Options':'nosniff'}});
  }catch{
    // Preserve the map when optimization or its upstream request fails.
    return new Response(null,{status:307,headers:{Location:`https://tile.openstreetmap.org/${key}.png`,'Cache-Control':'no-store'}});
  }
}
