import {getRainFrames} from '@/lib/weather/providers';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  try{const catalog=await getRainFrames();const frame=catalog.frames.find(item=>item.id===id);return Response.json(frame||{status:'unavailable'},{status:frame?200:404,headers:{'Cache-Control':'public, max-age=30'}});}
  catch{return Response.json({status:'unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
