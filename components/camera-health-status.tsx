'use client';
import {AlertTriangle, ChevronDown, CircleHelp, Clock3, Radio, WifiOff} from 'lucide-react';
import type {Camera} from '@/lib/catalog';
import {availabilityLabels, checkedAgo, freshnessLabels, healthLabel, healthProblem, type CameraHealth, type CameraHealthMap} from '@/lib/camera-health';
import './camera-health-status.css';
export function HealthBadge({health, time = false}: {health?: CameraHealth; time?: boolean}) {
  const state = !health || health.stale ? 'unknown' : health.status;
  const Icon = state === 'unavailable' ? WifiOff : state === 'rechecking' ? Clock3 : state === 'unknown' ? CircleHelp : Radio;
  const warning = state === 'connected' && (health?.freshness === 'suspected-frozen' || health?.freshness === 'delayed') ? health.freshness : null;
  return <span className="health-status">
    <span className="health-badge" data-state={state}><Icon size={12} aria-hidden="true"/>{state === 'connected' ? availabilityLabels.connected : healthLabel(health)}</span>
    {warning && <span className="health-badge" data-state={warning}><AlertTriangle size={12} aria-hidden="true"/>{freshnessLabels[warning]}</span>}
    {time && <small>{checkedAgo(health?.checkedAt || 0)}{health?.stale && health.checkedAt ? ' · Hasil lama' : ''}</small>}
  </span>;
}
function alternatives(camera: Camera, cameras: Camera[], health: CameraHealthMap) {
  const healthy = cameras.filter(c => c.id !== camera.id && health[c.id]?.status === 'connected' && !health[c.id].stale && !healthProblem(health[c.id]));
  if (!camera.position) return healthy.filter(c => c.category === camera.category).slice(0, 3);
  const distance = (c: Camera) => {
    if (!c.position) return Infinity;
    const radians = Math.PI / 180, lat = camera.position!.lat * radians, other = c.position.lat * radians;
    return Math.sin((other - lat) / 2) ** 2 + Math.cos(lat) * Math.cos(other) * Math.sin((c.position.lng - camera.position!.lng) * radians / 2) ** 2;
  };
  return healthy.filter(c => c.position).sort((a,b) => distance(a) - distance(b)).slice(0, 3);
}
const mobileCheckTime = new Intl.DateTimeFormat('id-ID', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta'});

export function CameraHealthDetail({camera, cameras, health, failed, fromProduction, compact = false, onSelect}: {
  camera: Camera; cameras: Camera[]; health: CameraHealthMap; failed: boolean; fromProduction?: boolean; compact?: boolean; onSelect: (camera: Camera) => void;
}) {
  const value = health[camera.id];
  const hasProblem = failed || healthProblem(value);
  const recommended = hasProblem ? alternatives(camera, cameras, health) : [];
  const suggestions = recommended.length
    ? <div className="health-alternatives"><strong>{camera.position ? 'Kamera sehat terdekat' : 'Alternatif kategori yang sama'}</strong>{recommended.map(c => <button type="button" key={c.id} onClick={() => onSelect(c)}>{c.name} →</button>)}</div>
    : hasProblem ? <p>Belum ada alternatif dengan hasil pemeriksaan terbaru. Anda tetap bisa mencoba kamera lain.</p> : null;
  const frozenHint = value?.freshness === 'suspected-frozen'
    ? <p>Area tengah hampir tidak berubah pada {value.evidence.samples} sampel selama sedikitnya 10 menit. Adegan sepi juga dapat menyerupai gambar macet.</p>
    : null;

  if (compact) {
    return <details className="camera-health-compact">
      <summary>
        <HealthBadge health={value} time/>
        <span className="sr-only">Detail pemeriksaan kamera</span>
        <ChevronDown size={16} aria-hidden="true"/>
      </summary>
      <div className="camera-health-compact-body">
        <dl>
          <div><dt>Kesegaran</dt><dd>{freshnessLabels[value?.freshness ?? 'unverified']}</dd></div>
          {value?.lastValidAt && <div><dt>Gambar valid</dt><dd><time dateTime={new Date(value.lastValidAt).toISOString()}>{mobileCheckTime.format(value.lastValidAt)} WIB</time></dd></div>}
          {value?.lastChangedAt && <div><dt>Perubahan terakhir</dt><dd><time dateTime={new Date(value.lastChangedAt).toISOString()}>{mobileCheckTime.format(value.lastChangedAt)} WIB</time></dd></div>}
          <div><dt>Waktu frame</dt><dd>{value?.frameAt ? mobileCheckTime.format(value.frameAt) + ' WIB' : 'Belum tersedia'}</dd></div>
          {fromProduction && <div><dt>Sumber status</dt><dd>Pantau Jombang produksi</dd></div>}
        </dl>
        {frozenHint}
        {suggestions}
      </div>
    </details>;
  }

  return <section className="camera-health-detail" aria-label="Kesehatan kamera"><HealthBadge health={value} time/>
    {fromProduction && <small>Hasil pemeriksaan dari Pantau Jombang produksi</small>}
    <p>{value ? `${availabilityLabels[value.status]} · ${freshnessLabels[value.freshness]}` : 'Worker belum memeriksa kamera ini.'}</p>
    <p>{value?.frameAt ? `Waktu frame sumber: ${new Date(value.frameAt).toLocaleString('id-ID')}` : 'Waktu pengambilan gambar belum bisa diverifikasi.'}</p>
    {value?.lastValidAt && <small>Gambar valid terakhir: {new Date(value.lastValidAt).toLocaleString('id-ID')}</small>}
    {value?.lastChangedAt && <small>Perubahan visual terakhir: {new Date(value.lastChangedAt).toLocaleString('id-ID')}</small>}
    {frozenHint}
    {suggestions}
  </section>;
}
