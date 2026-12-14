import {promises as fs} from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {cameras, cameraById, monitorIds} from '../catalog';
import {HEALTH_STALE_MS, unknownHealth, type HealthSnapshot, type HealthEvent, type PublicHealth} from '../camera-health';

export const healthDirectory = path.resolve(process.env.CAMERA_HEALTH_DIR || '.local/camera-health');
export const historyLimit = 50 * 1024 * 1024;
export const retentionMs = 7 * 86400_000;
export function emptySnapshot(): HealthSnapshot {
  return {version: 1, updatedAt: 0, cameras: {}, aggregates: {}, worker: null, source: {state: 'unknown', reason: null, since: 0, retryAt: null}};
}
export async function readJson<T>(file: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(path.join(healthDirectory, file), 'utf8')) as T; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return fallback; throw new Error('Penyimpanan monitoring tidak dapat dibaca.'); }
}
export async function atomicJson(file: string, data: unknown) {
  await fs.mkdir(healthDirectory, {recursive: true});
  const target = path.join(healthDirectory, file), temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
  try { await fs.writeFile(temp, JSON.stringify(data), {flag: 'wx'}); await fs.rename(temp, target); }
  finally { await fs.unlink(temp).catch(() => {}); }
}
export const readSnapshot = () => readJson('snapshot.json', emptySnapshot());
export async function readHistory() { return readJson<HealthEvent[]>('history.json', []); }
export function publicSnapshot(snapshot: HealthSnapshot, ids = cameras.map(c => c.id), now = Date.now()): PublicHealth {
  const running = !!snapshot.worker && now - snapshot.worker.heartbeat <= 30_000;
  return {updatedAt: snapshot.updatedAt, workerState: snapshot.worker ? running ? 'running' : 'stopped' : 'not-started', source: snapshot.source, liveCheck: snapshot.liveCheck, cameras: Object.fromEntries(ids.map(id => {
    const value = snapshot.cameras[cameraById.get(id)?.monitorId ?? id] || unknownHealth();
    const stale = !running || now - value.checkedAt > HEALTH_STALE_MS;
    return [id, {...value, stale, ...(stale ? {freshness: 'unverified' as const} : {})}];
  }))};
}
export async function storageSize() {
  let bytes = 0;
  for (const entry of await fs.readdir(healthDirectory, {withFileTypes: true}).catch(() => [])) if (entry.isFile()) bytes += (await fs.stat(path.join(healthDirectory, entry.name))).size;
  return bytes;
}
/** Exclusive directory lock shared by web processes; never steals a live PID's lock. */
export async function acquireLock(name: string) {
  if (!['worker', 'queue'].includes(name)) throw new Error('Lock monitoring tidak valid.');
  await fs.mkdir(healthDirectory, {recursive: true});
  const location = path.join(healthDirectory, `${name}.lock`);
  try { await fs.mkdir(location); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    let pid: number;
    try { pid = Number(await fs.readFile(path.join(location, 'pid'), 'utf8')); }
    catch { throw new Error('Monitoring sedang dikunci; coba lagi.'); }
    if (!Number.isInteger(pid) || pid <= 0) throw new Error('Lock monitoring perlu diperiksa.');
    try { process.kill(pid, 0); throw new Error('Proses monitoring lain masih berjalan.'); }
    catch (probe) { if ((probe as NodeJS.ErrnoException).code !== 'ESRCH') throw probe; }
    await fs.rm(location, {recursive: true});
    await fs.mkdir(location);
  }
  await fs.writeFile(path.join(location, 'pid'), String(process.pid));
  return async () => { await fs.rm(location, {recursive: true}); };
}
export type RecheckRequest = {id: number; requestedAt: number; pending: boolean};
export async function enqueueRecheck(ids: number[], now = Date.now()) {
  if (!ids.length || ids.length > 4 || !ids.every(id => Number.isInteger(id) && cameraById.has(id))) throw new Error('Pilih maksimal empat kamera terdaftar.');
  const uniqueMonitors = [...new Set(ids.map(id => cameraById.get(id)!.monitorId))];
  const release = await acquireLock('queue');
  try {
    const requests = await readJson<Record<number, RecheckRequest>>('requests.json', {});
    if (uniqueMonitors.some(id => requests[id] && now - requests[id].requestedAt < 60_000)) return {accepted: false, reason: 'Tunggu satu menit sebelum memeriksa kamera yang sama.'};
    for (const id of uniqueMonitors) requests[id] = {id, requestedAt: now, pending: true};
    await atomicJson('requests.json', requests);
    return {accepted: true, reason: 'Pemeriksaan diantrekan. Jalankan worker lokal agar diproses.'};
  } finally { await release(); }
}
export async function consumeRequests() {
  let release: (() => Promise<void>);
  try { release = await acquireLock('queue'); } catch { return []; }
  try {
    const requests = await readJson<Record<number, RecheckRequest>>('requests.json', {});
    const ids = Object.values(requests).filter(r => r.pending && monitorIds.includes(r.id)).map(r => r.id);
    for (const id of ids) requests[id].pending = false;
    if (ids.length) await atomicJson('requests.json', requests);
    return ids;
  } finally { await release(); }
}
