'use client';

import {useId, useRef, useState} from 'react';
import {ArrowUpRight, Camera as CameraIcon, ChevronRight, LocateFixed, MapPin, Search, X} from 'lucide-react';
import {Dialog, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import type {Camera} from '@/lib/catalog';
import {HealthBadge} from '@/components/camera-health-status';
import type {CameraHealthMap} from '@/lib/camera-health';
import './camera-cluster-dialog.css';

export function CameraClusterDialog({open, onOpenChange, cameras, health, onSelect, onZoom, onCloseAutoFocus, compactMobile = false}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cameras: Camera[];
  health: CameraHealthMap;
  onSelect: (camera: Camera) => void;
  onZoom: () => void;
  onCloseAutoFocus: (event: Event) => void;
  compactMobile?: boolean;
}) {
  const [query, setQuery] = useState('');
  const title = useRef<HTMLHeadingElement>(null);
  const searchId = useId();
  const normalized = query.trim().toLocaleLowerCase('id');
  const results = cameras.filter(camera => `${camera.name} ${camera.aliases.join(' ')} ${camera.category} ${camera.id}`.toLocaleLowerCase('id').includes(normalized));
  const categories = Array.from(new Set(cameras.map(camera => camera.category)));
  const showSearch = !compactMobile || cameras.length >= 6 || Boolean(query);

  function changeOpen(next: boolean) {
    onOpenChange(next);
    if (!next) setQuery('');
  }

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogContent className={`city-angle-dialog${compactMobile ? ' p2-cluster-dialog' : ''}`} overlayClassName={`city-angle-overlay${compactMobile ? ' p2-cluster-overlay' : ''}`} closeLabel="Tutup pilihan sudut kota" onCloseAutoFocus={onCloseAutoFocus} onOpenAutoFocus={event => {
      // Keep the location list visible on phones instead of immediately opening the keyboard.
      if (window.matchMedia('(max-width:599px)').matches) {event.preventDefault(); title.current?.focus({preventScroll: true});}
    }}>
      <header className="city-angle-header">
        <div className="city-angle-eyebrow"><span><MapPin size={13} aria-hidden="true"/>JELAJAHI SEKITAR TITIK INI</span><span className="city-angle-total"><CameraIcon size={13} aria-hidden="true"/>{cameras.length} kamera</span></div>
        <DialogTitle ref={title} tabIndex={-1}>{compactMobile ? <><span>{cameras.length} kamera</span> di titik ini</> : <>Pilih sudut <span>kota.</span></>}</DialogTitle>
        <DialogDescription>Kenali lokasinya, lalu pilih kamera yang ingin kamu lihat.</DialogDescription>
        <div className="city-angle-categories" aria-label="Kategori dalam kelompok ini">{categories.map(category => <span key={category}>{category}</span>)}</div>
      </header>

      {showSearch && <div className="city-angle-search-area">
        <label htmlFor={searchId}>Mau lihat lokasi mana?</label>
        <div className="city-angle-search"><Search size={18} aria-hidden="true"/><Input id={searchId} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari nama lokasi atau nomor kamera…" autoComplete="off" maxLength={120}/>{query && <button type="button" aria-label="Hapus pencarian lokasi" onClick={() => {setQuery(''); document.getElementById(searchId)?.focus();}}><X size={16} aria-hidden="true"/></button>}</div>
        <div className="city-angle-list-heading"><span>LOKASI DALAM KELOMPOK</span><span role="status" aria-live="polite">{results.length} dari {cameras.length} kamera</span></div>
      </div>}

      <div className="city-angle-results">
        {results.length ? <ul aria-label="Pilih kamera di sekitar titik ini">{results.map(camera => <li key={camera.id}>
          <button type="button" className="city-angle-camera" onClick={() => {changeOpen(false); onSelect(camera);}}>
            <span className="city-angle-thumbnail"><CameraThumbnail camera={camera} sizes="80px"/></span>
            <span className="city-angle-camera-copy"><span className="city-angle-camera-meta">{camera.category}<span>CAM {camera.monitorId}</span></span><strong>{camera.name}</strong><HealthBadge health={health[camera.id]} time/><span className="city-angle-camera-action" data-unavailable={health[camera.id]?.status === 'unavailable' || undefined}>{health[camera.id]?.status === 'unavailable' ? 'Indikasi tidak tersedia · coba buka' : 'Lihat kamera ini'}<ArrowUpRight size={13} aria-hidden="true"/></span></span>
            <span className="city-angle-camera-arrow" aria-hidden="true"><ChevronRight size={19}/></span>
          </button>
        </li>)}</ul> : <div className="city-angle-empty"><Search size={25} aria-hidden="true"/><strong>Lokasinya belum ketemu.</strong><p>Coba nama lain di kelompok ini atau hapus pencarian.</p><Button variant="outline" onClick={() => setQuery('')}>Tampilkan semua lokasi</Button></div>}
      </div>

      <footer className="city-angle-footer"><p><CameraIcon size={15} aria-hidden="true"/><span>Sampul berupa arsip, foto area, atau ilustrasi.<br/>Tayangan dibuka setelah kamu memilih kamera.</span></p><Button variant="outline" onClick={() => {changeOpen(false); onZoom();}}><LocateFixed size={17} aria-hidden="true"/>Perbesar area</Button></footer>
    </DialogContent>
  </Dialog>;
}
