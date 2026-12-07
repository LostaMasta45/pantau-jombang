'use client';
import {useState} from 'react';
import {ToggleGroup} from 'radix-ui';
import {CloudDrizzle,CloudLightning,CloudRain,CloudRainWind} from 'lucide-react';
import {RAIN_PALETTE_GRADIENT} from '@/lib/weather/rain-palette';
import {RAIN_PLAIN_LEVELS} from '@/lib/weather/plain-language';

const LEVEL_ICONS={
  light:CloudDrizzle,
  rising:CloudRain,
  heavy:CloudRainWind,
  storm:CloudLightning,
} as const;

export function RainLegend(){
  const [selected,setSelected]=useState<string>('heavy');
  const intensity=RAIN_PLAIN_LEVELS.find(item=>item.id===selected)||RAIN_PLAIN_LEVELS[0];

  return (
    <div className="wx-rain-legend tc-rain-legend" aria-label="Arti warna hujan di peta">
      <div className="wx-legend-heading">
        <h3>Arti warna di peta</h3>
        <span>Ketuk warna untuk cek tips</span>
      </div>
      <div className="wx-legend-spectrum">
        <div
          className="wx-legend-gradient"
          style={{background:RAIN_PALETTE_GRADIENT}}
          role="img"
          aria-label="Hijau hujan ringan atau gerimis, kuning mulai deras, oranye hujan deras, merah sangat lebat atau badai."
        />
        <i className="wx-legend-marker" style={{left:intensity.position}} aria-hidden="true"/>
      </div>
      <ToggleGroup.Root
        type="single"
        value={selected}
        onValueChange={value=>{if(value)setSelected(value);}}
        className="tc-intensity-options"
        aria-label="Pilih tingkat warna hujan"
      >
        {RAIN_PLAIN_LEVELS.map(level=>{
          const Icon=LEVEL_ICONS[level.id];
          return (
            <ToggleGroup.Item key={level.id} value={level.id}>
              <i className="tc-intensity-dot" style={{background:level.color}} aria-hidden="true"/>
              <Icon size={15} aria-hidden="true"/>
              <span>{level.shortLabel}</span>
            </ToggleGroup.Item>
          );
        })}
      </ToggleGroup.Root>
      <div className="wx-intensity-description tc-intensity-card" style={{background:intensity.tint}} role="status" aria-live="polite">
        <i style={{background:intensity.color}} aria-hidden="true"/>
        <div>
          <strong>{intensity.label}</strong>
          <p>{intensity.summary}</p>
          <small className="tc-intensity-tip">Tips: {intensity.tip}</small>
        </div>
      </div>
    </div>
  );
}

export function RainLegendDetails(){
  return (
    <div className="wx-legend-details">
      <h3>Ringkasan 4 warna hujan</h3>
      <ul>
        {RAIN_PLAIN_LEVELS.map(item=>(
          <li key={item.id}>
            <i style={{background:item.color}} aria-hidden="true"/>
            <span>
              <strong>{item.label}</strong>
              <small>{item.summary} {item.tip}</small>
            </span>
          </li>
        ))}
      </ul>
      <p>Peta terkini berasal dari satelit BMKG Himawari-9 Jawa Timur tiap 10 menit. Awan tipis tanpa hujan sengaja tidak diwarnai agar peta jalan tetap bersih dibaca.</p>
    </div>
  );
}
