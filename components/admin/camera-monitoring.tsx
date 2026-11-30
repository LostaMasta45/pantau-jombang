'use client';
import {useCallback, useEffect, useState} from 'react';
import Link from 'next/link';
import {HealthBadge} from '@/components/camera-health-status';
import {healthFilters, matchesHealth, healthProblem, checkedAgo, availabilityLabels, freshnessLabels, type HealthFilter, type PublicHealth, type HealthAggregate, type HealthEvent, type WorkerHealth, type SourceHealth} from '@/lib/camera-health';
type Camera = {id: number; name: string; category: string};
type Monitoring = PublicHealth & {aggregates: Record<number, HealthAggregate>; history?: HealthEvent[]};
function useLocalHealth<T>(url: string, version = 0) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    let alive = true, busy = false, failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined, controller: AbortController | undefined;
    async function load() {
      if (document.hidden || busy || !alive) return;
      busy = true; clearTimeout(timer); controller = new AbortController();
      try {
        const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)])});
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || 'Data monitoring belum tersedia.');
        if (alive) {setData(body); setError('');} failures = 0;
      } catch (failure) {if (alive && !document.hidden) {setError((failure as Error).message); failures++;}}
      finally {busy = false; if (alive && !document.hidden) timer = setTimeout(load, Math.min(120000, 30000 * 2 ** failures));}
    }
    const visible = () => {if (document.hidden) {clearTimeout(timer); controller?.abort();} else void load();};
    void load(); document.addEventListener('visibilitychange', visible);
    return () => {alive = false; controller?.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', visible);};
  }, [url, version, attempt]);
  return {data, error, refresh};
}
const time = (at: number | null | undefined) => at ? new Date(at).toLocaleString('id-ID', {timeZone: 'Asia/Jakarta'}) + ' WIB' : 'Belum tersedia';
const ratio = (value?: {total: number; successful: number}) => value?.total ? `${Math.round(value.successful / value.total * 100)}% (${value.successful}/${value.total})` : 'Belum ada sampel';
export function CameraMonitoring({cameras, superadmin, version}: {cameras: Camera[]; superadmin: boolean; version: number}) {
  const {data, error, refresh} = useLocalHealth<Monitoring>('/api/admin/camera-health', version);
  const [filter, setFilter] = useState<HealthFilter>('Semua'), [query, setQuery] = useState(''), [issues, setIssues] = useState(false), [sort, setSort] = useState('problem');
  const [selected, setSelected] = useState<number[]>([]), [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [historyId, setHistoryId] = useState<number | null>(null), [events, setEvents] = useState<HealthEvent[] | null>(null), [historyError, setHistoryError] = useState('');
  useEffect(() => {
    if (historyId === null) return;
    const abort = new AbortController(); setEvents(null); setHistoryError('');
    void fetch(`/api/admin/camera-health?id=${historyId}`, {cache: 'no-store', signal: abort.signal}).then(async response => {
      const body = await response.json(); if (!response.ok) throw new Error(body.error); setEvents(body.history);
    }).catch(failure => {if (!abort.signal.aborted) setHistoryError(failure.message);});
    return () => abort.abort();
  }, [historyId, version]);
  const health = data?.cameras || {};
  const rows = cameras.filter(camera => matchesHealth(health[camera.id], filter) && (!issues || healthProblem(health[camera.id])) && `${camera.name} ${camera.id}`.toLocaleLowerCase('id').includes(query.toLocaleLowerCase('id'))).sort((a,b) => sort === 'checked' ? (health[a.id]?.checkedAt || 0) - (health[b.id]?.checkedAt || 0) : Number(healthProblem(health[b.id])) - Number(healthProblem(health[a.id])) || a.name.localeCompare(b.name, 'id'));
  async function recheck() {
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/admin/camera-health/recheck', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ids: selected}), signal: AbortSignal.timeout(10000)});
      const body = await response.json(); if (!response.ok) throw new Error(body.reason || body.error);
      setNotice(body.reason); setSelected([]); refresh();
    } catch (failure) {setNotice((failure as Error).message);} finally {setBusy(false);}
  }
  return <section className="admin-panel health-monitoring"><div className="admin-panel-heading"><h2>Pemeriksaan kamera bersama</h2><span className="admin-tag">Lingkungan lokal</span></div>
    <p className="admin-panel-copy">{data?.workerState === 'running' ? 'Worker aktif.' : data?.workerState === 'stopped' ? 'Worker terhenti; hasil ditandai lama.' : 'Worker belum dijalankan.'} {data?.source.state === 'interrupted' ? 'Sumber mengalami gangguan bersama; status kamera tidak dipaksa offline.' : 'Status berasal dari sampel terjadwal, terpisah dari tayangan pengunjung. Jumlah sambungan dan kesegaran dapat saling tumpang tindih.'}</p>
    {error && <p role="alert">Data terakhir mungkin lama. {error} <button onClick={refresh}>Coba lagi</button></p>}
    <div className="health-counts">{(['Tersambung', 'Tidak tersambung', 'Diduga macet', 'Belum terverifikasi'] as HealthFilter[]).map(label => <button type="button" key={label} onClick={() => setFilter(label)} aria-pressed={filter === label}><strong>{data ? cameras.filter(c => matchesHealth(health[c.id], label)).length : '—'}</strong>{label}</button>)}</div>
    <div className="health-admin-filters"><label>Cari kamera<input value={query} onChange={e => setQuery(e.target.value)} placeholder="Nama / nomor"/></label><label>Status<select value={filter} onChange={e => setFilter(e.target.value as HealthFilter)}>{healthFilters.map(label => <option key={label}>{label}</option>)}</select></label><label>Urutan<select value={sort} onChange={e => setSort(e.target.value)}><option value="problem">Gangguan dahulu</option><option value="checked">Pemeriksaan terlama</option></select></label><label><input type="checkbox" checked={issues} onChange={e => setIssues(e.target.checked)}/>Hanya masalah</label></div>
    {superadmin && <div className="health-admin-actions"><button className="admin-button" disabled={busy || selected.length < 1} onClick={() => void recheck()}>{busy ? 'Mengantrekan…' : `Periksa ulang (${selected.length}/4)`}</button><span>Cooldown 1 menit per kamera</span></div>}
    {notice && <p role="status">{notice}</p>}
    <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Hasil monitoring CCTV lokal"><table><thead><tr>{superadmin && <th>Pilih</th>}<th>Kamera</th><th>Sambungan / kesegaran</th><th>Pemeriksaan</th><th>Keberhasilan sampel 24 jam / 7 hari</th><th>Histori</th></tr></thead><tbody>{rows.map(camera => <tr key={camera.id}>{superadmin && <td><input type="checkbox" aria-label={`Periksa ${camera.name}`} checked={selected.includes(camera.id)} disabled={!selected.includes(camera.id) && selected.length === 4} onChange={e => setSelected(ids => e.target.checked ? [...ids, camera.id] : ids.filter(id => id !== camera.id))}/></td>}<td><Link href={`/pantau?camera=${camera.id}`} target="_blank" rel="noopener noreferrer">{camera.name}</Link><small className="admin-cell-subtitle">{camera.category}</small></td><td><HealthBadge health={health[camera.id]}/><small className="admin-cell-subtitle">{freshnessLabels[health[camera.id]?.freshness || 'unverified']}</small></td><td>{checkedAgo(health[camera.id]?.checkedAt || 0)}<small className="admin-cell-subtitle">{time(health[camera.id]?.checkedAt)}</small></td><td>{ratio(data?.aggregates[camera.id]?.day)}<small className="admin-cell-subtitle">{ratio(data?.aggregates[camera.id]?.week)}</small></td><td><button type="button" className="admin-button" onClick={() => setHistoryId(camera.id)}>Lihat 7 hari</button></td></tr>)}</tbody></table></div>
    {!rows.length && <p>Tidak ada kamera yang sesuai filter.</p>}
    {historyId !== null && <section className="health-history" aria-label="Histori kamera"><div className="admin-panel-heading"><h3>{cameras.find(c => c.id === historyId)?.name} · 7 hari</h3><button className="admin-button" onClick={() => setHistoryId(null)}>Tutup histori</button></div>
      {health[historyId]?.evidence && <p className="admin-panel-copy">Bukti saat ini: {health[historyId].evidence.samples} sampel; sejak {time(health[historyId].evidence.since)}; pembanding {time(health[historyId].evidence.comparedAt)}. Jarak hash {health[historyId].evidence.hashDistance ?? '—'} / 64; selisih piksel {health[historyId].evidence.pixelDifference?.toFixed(2) ?? '—'} / 255. Dugaan memerlukan ≥3 sampel, ≥10 menit, jarak hash ≤2 dan selisih ≤1,2.</p>}
      {historyError ? <p role="alert">{historyError}</p> : events === null ? <p role="status">Memuat histori…</p> : !events.length ? <p>Belum ada sampel pada periode ini.</p> : <div className="admin-table-scroll health-history-scroll" tabIndex={0} role="region" aria-label="Sampel pemeriksaan"><table><thead><tr><th>Waktu</th><th>Hasil</th><th>Kesegaran</th><th>Alasan / respons</th></tr></thead><tbody>{events.toReversed().map((event, index) => <tr key={`${event.at}-${index}`}><td>{time(event.at)}</td><td>{event.previous && event.previous !== event.status ? `${availabilityLabels[event.previous]} → ` : ''}{availabilityLabels[event.status]}</td><td>{freshnessLabels[event.freshness]}</td><td>{event.reason || 'Gambar valid'} · {event.responseMs} ms</td></tr>)}</tbody></table></div>}
    </section>}
  </section>;
}
type SystemHealth = {environment: string; checkedAt: number; workerState: string; worker: WorkerHealth | null; source: SourceHealth; sourceHistory: HealthEvent[]; application: {uptimeSeconds: number; memoryBytes: number; cpuPercent: number}; storageBytes: number; requested: number};
export function SystemMonitoring({version}: {version: number}) {
  const {data, error, refresh} = useLocalHealth<SystemHealth>('/api/admin/system-health', version);
  return <section className="admin-panel"><div className="admin-panel-heading"><h2>Kesehatan aplikasi dan worker</h2><span className="admin-tag">Lingkungan lokal</span></div><p className="admin-panel-copy">Angka proses di komputer ini; bukan kondisi VPS produksi.</p>{error && <p role="alert">Data mungkin lama: {error} <button onClick={refresh}>Coba lagi</button></p>}{data ? <dl className="health-system-grid">{Object.entries({
    'Worker': data.workerState, 'Heartbeat': time(data.worker?.heartbeat), 'Sumber CCTV': data.source.state, 'Gangguan sumber': data.source.reason || 'Tidak ada', 'Antrean terjadwal': data.worker?.queue ?? '—', 'Antrean manual': data.requested,
    'Respons sesi sumber': data.worker?.sourceResponseMs === null || !data.worker ? '—' : `${data.worker.sourceResponseMs} ms`, 'Memori worker': data.worker ? `${(data.worker.memoryBytes / 1048576).toFixed(1)} MB` : '—', 'CPU worker (interval)': data.worker ? `${data.worker.cpuPercent}%` : '—',
    'Memori aplikasi': `${(data.application.memoryBytes / 1048576).toFixed(1)} MB`, 'CPU aplikasi (interval)': `${data.application.cpuPercent}%`, 'Uptime aplikasi': `${data.application.uptimeSeconds} detik`, 'Penyimpanan monitoring': `${(data.storageBytes / 1048576).toFixed(2)} MB / 50 MB`, 'Diperbarui': time(data.checkedAt),
  }).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : <p role="status">Memuat kesehatan lokal…</p>}{data && <details><summary>Histori sumber · 7 hari, maksimal 100 perubahan terbaru</summary>{data.sourceHistory.length ? <ol>{data.sourceHistory.toReversed().map((event,index) => <li key={`${event.at}-${index}`}>{time(event.at)} · {event.sourceState === 'ready' ? 'Sumber pulih' : 'Sumber terganggu'} · {event.reason || 'Sesi tersedia'}</li>)}</ol> : <p>Belum ada perubahan sumber.</p>}</details>}</section>;
}
