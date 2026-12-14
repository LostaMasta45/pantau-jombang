import {readFile, rename, writeFile} from 'node:fs/promises';
import {publicLocations} from '../lib/upstream-core';
import {sourceAgent} from '../lib/source-tls';

const target = new URL('../data/kominfo-v2.json', import.meta.url);
const temp = new URL('../data/kominfo-v2.json.tmp', import.meta.url);
type Location = Awaited<ReturnType<typeof publicLocations>>[number] & {id: number};

async function sync() {
  const old: Location[] = await readFile(target, 'utf8').then(JSON.parse).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const locations = await publicLocations();
  const previous = new Map(old.map(row => [row.sourceId, row.id]));
  // Kuliner 2 retains its existing Pantau URL. Kuliner 6 has no separate
  // historical URL, so it uses the official location ID. Both share video.
  const initial = new Map([[12, 99], [15, 15]]);
  const used = new Set<number>();
  const rows = locations.map(row => {
    const id = previous.get(row.sourceId) ?? initial.get(row.sourceId) ?? row.monitorId;
    if (used.has(id) || old.some(item => item.id === id && item.sourceId !== row.sourceId)) {
      throw new Error('ID lokasi bertabrakan, periksa pemetaan sebelum memperbarui katalog.');
    }
    used.add(id);
    return {id, ...row};
  });
  const monitors = new Set(rows.map(item => item.monitorId));
  const output = '[\n' + rows.map(row => '  ' + JSON.stringify(row)).join(',\n') + '\n]\n';
  if (JSON.stringify(old) !== JSON.stringify(rows)) {
    await writeFile(temp, output);
    await rename(temp, target);
  }
  console.log(rows.length, 'lokasi Kominfo,', monitors.size, 'monitor unik.');
}

try { await sync(); }
finally { sourceAgent.destroy(); }
