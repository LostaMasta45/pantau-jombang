'use client';
import {useState} from 'react';
import {ToggleGroup} from 'radix-ui';
import {CloudDrizzle,CloudRain,CloudLightning} from 'lucide-react';
import {RAIN_LEGEND,RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';

const INTENSITIES=[
  {
    id:'light',
    label:'Ringan–sedang',
    range:'BMKG Moderate',
    color:RAIN_LEGEND[0].color,
    position:'18%',
    Icon:CloudDrizzle,
    description:'Hijau menandakan inti hujan ringan hingga sedang (gerimis sampai hujan merata) yang aktif pada satelit BMKG Himawari-9.',
  },
  {
    id:'heavy',
    label:'Lebat / deras',
    range:'BMKG Heavy',
    color:RAIN_LEGEND[1].color,
    position:'64%',
    Icon:CloudRain,
    description:'Oranye menandakan inti hujan lebat hingga deras yang aktif (tepi kuning menunjukkan zona penguatan). Waspada jarak pandang berkurang dan genangan.',
  },
  {
    id:'very-heavy',
    label:'Sangat lebat',
    range:'BMKG Very Heavy',
    color:RAIN_LEGEND[2].color,
    position:'91%',
    Icon:CloudLightning,
    description:'Merah hingga merah tua menandakan inti hujan sangat lebat atau badai. Tetap waspada potensi petir dan angin kencang.',
  },
] as const;

export function RainLegend(){
  const [selected,setSelected]=useState('heavy');
  const intensity=INTENSITIES.find(item=>item.id===selected)||INTENSITIES[0];
  return <div className="wx-rain-legend" aria-label="Legenda intensitas inti hujan">
    <div className="wx-legend-heading"><h3>Spektrum hujan</h3><span>BMKG Himawari-9</span></div>
    <div className="wx-legend-spectrum"><div className="wx-legend-gradient" style={{background:RAIN_PALETTE_GRADIENT}} role="img" aria-label="Hijau hujan ringan hingga sedang, tepi kuning penguatan, oranye hujan lebat atau deras, merah sangat lebat atau badai."/><i className="wx-legend-marker" style={{left:intensity.position}} aria-hidden="true"/></div>
    <ToggleGroup.Root type="single" value={selected} onValueChange={value=>{if(value)setSelected(value);}} className="wx-intensity-options" aria-label="Jelajahi arti warna hujan">{INTENSITIES.map(({id,label,Icon})=><ToggleGroup.Item key={id} value={id}><Icon size={17} aria-hidden="true"/><span>{label}</span></ToggleGroup.Item>)}</ToggleGroup.Root>
    <div className="wx-intensity-description" role="status" aria-live="polite"><i style={{background:intensity.color}} aria-hidden="true"/><div><strong>{intensity.label}<span>{intensity.range}</span></strong><p>{intensity.description}</p></div></div>
  </div>;
}

export function RainLegendDetails(){
  return <div className="wx-legend-details"><h3>Arti warna di peta</h3><ul>{RAIN_LEGEND.map(item=><li key={item.label}><i style={{background:item.color}} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.description}</small></span><span>{item.range}</span></li>)}</ul><p>Peta terkini hanya menampilkan inti hujan aktif dari BMKG Himawari-9 Jawa Timur (diperbarui tiap 10 menit). Tutupan awan dingin tipis (BMKG Slight) sengaja dibiarkan bening agar peta tetap bersih saat tidak hujan.</p></div>;
}
