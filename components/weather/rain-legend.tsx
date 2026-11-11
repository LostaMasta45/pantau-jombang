'use client';
import {useState} from 'react';
import {ToggleGroup} from 'radix-ui';
import {CloudDrizzle,CloudRain,CloudLightning} from 'lucide-react';
import {RAIN_LEGEND,RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';

const INTENSITIES=[
  {id:'light',label:'Ringan',range:'<35 dBZ',color:RAIN_LEGEND[1].color,position:'20%',Icon:CloudDrizzle,description:'Biru hingga hijau menunjukkan estimasi hujan sangat ringan hingga ringan.'},
  {id:'moderate',label:'Sedang',range:'35–45 dBZ',color:RAIN_LEGEND[2].color,position:'55%',Icon:CloudRain,description:'Kuning hingga jingga menunjukkan estimasi hujan sedang.'},
  {id:'heavy',label:'Lebat',range:'≥45 dBZ',color:RAIN_LEGEND[3].color,position:'85%',Icon:CloudLightning,description:'Merah hingga ungu menunjukkan estimasi hujan lebat hingga sangat lebat.'},
] as const;

export function RainLegend(){
  const [selected,setSelected]=useState('light');
  const intensity=INTENSITIES.find(item=>item.id===selected)||INTENSITIES[0];
  return <div className="wx-rain-legend" aria-label="Legenda intensitas estimasi hujan">
    <div className="wx-legend-heading"><h3>Spektrum hujan</h3><span>Panduan warna</span></div>
    <div className="wx-legend-spectrum"><div className="wx-legend-gradient" style={{background:RAIN_PALETTE_GRADIENT}} role="img" aria-label="Biru dan hijau ringan, kuning dan jingga sedang, merah dan ungu lebat."/><i className="wx-legend-marker" style={{left:intensity.position}} aria-hidden="true"/></div>
    <ToggleGroup.Root type="single" value={selected} onValueChange={value=>{if(value)setSelected(value);}} className="wx-intensity-options" aria-label="Jelajahi arti warna hujan">{INTENSITIES.map(({id,label,Icon})=><ToggleGroup.Item key={id} value={id}><Icon size={17} aria-hidden="true"/><span>{label}</span></ToggleGroup.Item>)}</ToggleGroup.Root>
    <div className="wx-intensity-description" role="status" aria-live="polite"><i style={{background:intensity.color}} aria-hidden="true"/><div><strong>{intensity.label}<span>{intensity.range}</span></strong><p>{intensity.description}</p></div></div>
  </div>;
}

export function RainLegendDetails(){
  return <div className="wx-legend-details"><h3>Arti warna di peta</h3><ul>{RAIN_LEGEND.map(item=><li key={item.label}><i style={{background:item.color}} aria-hidden="true"/><span><strong>{item.label}</strong><small>{item.description}</small></span><span>{item.range}</span></li>)}</ul><p>Warna adalah panduan intensitas relatif dalam dBZ, bukan peluang hujan. Kuning berarti estimasi hujan sedang, bukan gerimis. Gradasi memperhalus tampilan; ketelitian tetap mengikuti data sumber.</p></div>;
}
