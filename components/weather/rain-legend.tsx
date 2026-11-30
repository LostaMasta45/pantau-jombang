'use client';
import {useState} from 'react';
import {ToggleGroup} from 'radix-ui';
import {CloudDrizzle,CloudRain,CloudLightning} from 'lucide-react';
import {RAIN_LEGEND,RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';

const INTENSITIES=[
  {id:'light',label:'Ringan–sedang',range:'BMKG Moderate',color:RAIN_LEGEND[0].color,position:'20%',Icon:CloudDrizzle,description:'Hijau menunjukkan inti hujan ringan hingga sedang yang aktif pada satelit BMKG Himawari-9.'},
  {id:'moderate',label:'Sedang–lebat',range:'Transisi lebat',color:RAIN_LEGEND[1].color,position:'52%',Icon:CloudRain,description:'Kuning menandakan penguatan hujan dari sedang menuju lebat.'},
  {id:'heavy',label:'Lebat',range:'BMKG Heavy+',color:RAIN_LEGEND[2].color,position:'82%',Icon:CloudLightning,description:'Jingga hingga merah dan ungu menunjukkan inti hujan lebat hingga sangat lebat.'},
] as const;

export function RainLegend(){
  const [selected,setSelected]=useState('light');
  const intensity=INTENSITIES.find(item=>item.id===selected)||INTENSITIES[0];
  return <div className="wx-rain-legend" aria-label="Legenda intensitas inti hujan">
    <div className="wx-legend-heading"><h3>Spektrum hujan</h3><span>BMKG Himawari-9</span></div>
    <div className="wx-legend-spectrum"><div className="wx-legend-gradient" style={{background:RAIN_PALETTE_GRADIENT}} role="img" aria-label="Hijau hujan ringan-sedang, kuning penguatan hujan, jingga hujan lebat, merah dan ungu sangat lebat."/><i className="wx-legend-marker" style={{left:intensity.position}} aria-hidden="true"/></div>
    <ToggleGroup.Root type="single" value={selected} onValueChange={value=>{if(value)setSelected(value);}} className="wx-intensity-options" aria-label="Jelajahi arti warna hujan">{INTENSITIES.map(({id,label,Icon})=><ToggleGroup.Item key={id} value={id}><Icon size={17} aria-hidden="true"/><span>{label}</span></ToggleGroup.Item>)}</ToggleGroup.Root>
    <div className="wx-intensity-description" role="status" aria-live="polite"><i style={{background:intensity.color}} aria-hidden="true"/><div><strong>{intensity.label}<span>{intensity.range}</span></strong><p>{intensity.description}</p></div></div>
  </div>;
}

export function RainLegendDetails(){
  return <div className="wx-legend-details"><h3>Arti warna di peta</h3><ul>{RAIN_LEGEND.map(item=><li key={item.label}><i style={{background:item.color}} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.description}</small></span><span>{item.range}</span></li>)}</ul><p>Peta terkini hanya menampilkan inti hujan aktif dari BMKG Himawari-9 Jawa Timur (diperbarui tiap 10 menit). Tutupan awan dingin tipis (BMKG Slight) sengaja dibiarkan bening agar peta tetap bersih saat tidak hujan.</p></div>;
}
