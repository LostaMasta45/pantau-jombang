'use client';
import {useEffect, useRef, useState} from 'react';
import type {VisitorLocation} from '@/lib/analytics/types';
import 'leaflet/dist/leaflet.css';

export default function VisitorMap({locations}: {locations: VisitorLocation[]}) {
  const root = useRef<HTMLDivElement>(null);
  const map = useRef<import('leaflet').Map | null>(null);
  const layer = useRef<import('leaflet').LayerGroup | null>(null);
  const latest = useRef(locations); latest.current = locations;
  const fitted = useRef(false);
  const [tileError, setTileError] = useState(false);
  useEffect(() => {
    let cancelled = false; let resize: ResizeObserver | undefined;
    void import('leaflet').then(L => {
      if (cancelled || !root.current) return;
      const instance = L.map(root.current, {scrollWheelZoom: false, preferCanvas: true}).setView([-7.55, 112.23], 9);
      map.current = instance;
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 13,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(instance);
      tiles.on('tileerror', () => setTileError(true)); tiles.on('tileload', () => setTileError(false));
      layer.current = L.layerGroup().addTo(instance);
      paint(L, latest.current);
      resize = new ResizeObserver(() => instance.invalidateSize()); resize.observe(root.current);
    });
    return () => {cancelled = true; resize?.disconnect(); map.current?.remove(); map.current = null; layer.current = null; fitted.current = false;};
  }, []);
  function paint(L: typeof import('leaflet'), points: VisitorLocation[]) {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    for (const point of points) {
      const circle = L.circle([point.lat, point.lng], {radius: point.accuracy, color: point.online ? '#227650' : '#797C70',
        weight: 1.5, fillOpacity: .16}).addTo(layer.current);
      // Only fixed text and server-generated IDs are used; no visitor-provided HTML.
      const label = document.createElement('div');
      label.textContent = `Pengunjung ${point.visitor} · ${point.online ? 'online' : 'sebelumnya'} · radius perkiraan ${Math.round(point.accuracy).toLocaleString('id-ID')} m`;
      circle.bindPopup(label);
    }
    if (!fitted.current && points.length) {
      map.current.fitBounds(L.latLngBounds(points.map(p => [p.lat,p.lng] as [number,number])), {padding: [45,45], maxZoom: 10}); fitted.current = true;
    }
  }
  useEffect(() => {if (map.current) void import('leaflet').then(L => paint(L, locations));}, [locations]);
  return <><div ref={root} className="admin-visitor-map" aria-label="Peta area perkiraan pengunjung yang menyetujui berbagi lokasi"/>{tileError && <p className="admin-panel-copy" role="status">Peta dasar belum berhasil dimuat. Daftar area dan waktu tetap dapat dibuka di bawah.</p>}</>;
}
