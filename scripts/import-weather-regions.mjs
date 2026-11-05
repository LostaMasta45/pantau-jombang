// Maintainer-only import. Runtime never downloads or executes SQL.
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const root=new URL('../',import.meta.url);
const base='https://raw.githubusercontent.com/cahyadsn/wilayah/master/';
async function read(path){
  const response=await fetch(base+path,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw new Error(`Region source HTTP ${response.status}`);
  return response.text();
}
const [codes,geometry,license]=await Promise.all([
  read('db/archive/wilayah_2023.sql'),read('db/archive/wilayah_level_1_2-2022.sql'),read('LICENSE'),
]);
const rows=Array.from(codes.matchAll(/\('([^']+)','([^']+)'\)/g)).filter(match=>match[1].startsWith('35.17'));
const districts=rows.filter(row=>row[1].length===8).map(row=>({code:row[1],name:row[2]}));
const villages=rows.filter(row=>row[1].length===13).map(row=>({code:row[1],name:row[2],district:row[1].slice(0,8)}));
const county=geometry.split('\n').find(line=>line.startsWith("('35.17',"));
const path=county?.match(/,'(\[.*\])',/);
if(districts.length!==21||villages.length!==306||!path)throw new Error('Unexpected Jombang source; review before importing.');
const ring=JSON.parse(path[1]).map(([lat,lng])=>[Number(lat.toFixed(6)),Number(lng.toFixed(6))]);
if(ring.some(point=>point.length!==2||point.some(value=>!Number.isFinite(value))))throw new Error('Invalid county boundary');
await mkdir(new URL('data/weather/',root),{recursive:true});
await writeFile(new URL('data/weather/jombang.json',root),JSON.stringify({
  source:{url:'https://github.com/cahyadsn/wilayah',codes:base+'db/archive/wilayah_2023.sql',boundary:base+'db/archive/wilayah_level_1_2-2022.sql',reference:'Kepmendagri No. 100.1.1-6117 Tahun 2022',license:'MIT',importedAt:new Date().toISOString(),codesSha256:createHash('sha256').update(codes).digest('hex'),boundarySha256:createHash('sha256').update(geometry).digest('hex')},
  code:'35.17',name:'Kabupaten Jombang',districts,villages,boundary:ring,
},null,2)+'\n');
await writeFile(new URL('data/weather/LICENSE-wilayah.txt',root),license);
console.log(`Imported ${districts.length} districts, ${villages.length} villages, ${ring.length} boundary vertices.`);
