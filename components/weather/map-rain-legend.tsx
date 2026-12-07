'use client';

import {useState} from 'react';
import {Popover} from 'radix-ui';
import {Droplets,Info,SlidersHorizontal} from 'lucide-react';
import {RAIN_PLAIN_LEVELS} from '@/lib/weather/plain-language';
import './map-rain-legend.css';

type Props = {
  enabled: boolean;
  opacity: number;
  onOpacity: (value: number) => void;
  onToggleRain: () => void;
};

export function MapRainLegend({enabled, opacity, onOpacity, onToggleRain}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="tc-map-legend-wrap" data-enabled={enabled}>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="tc-map-legend-pill"
            aria-label="Arti warna hujan di peta"
            title="Ketuk untuk melihat arti warna hujan"
          >
            {enabled ? (
              <>
                <span className="tc-map-legend-dots" aria-hidden="true">
                  {RAIN_PLAIN_LEVELS.map(level => (
                    <span key={level.id} className="tc-map-legend-item">
                      <i style={{background: level.color}} />
                      <span>{level.shortLabel}</span>
                    </span>
                  ))}
                </span>
                <Info size={14} className="tc-map-legend-info" aria-hidden="true" />
              </>
            ) : (
              <span className="tc-map-legend-off">
                <Droplets size={14} aria-hidden="true" />
                <span>Peta hujan nonaktif</span>
              </span>
            )}
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="tc-map-legend-popover" side="top" align="start" sideOffset={10}>
            <div className="tc-map-legend-pop-head">
              <strong>Arti Warna Hujan di Peta</strong>
              <button type="button" className="tc-legend-toggle-btn" onClick={onToggleRain}>
                {enabled ? 'Sembunyikan' : 'Tampilkan'}
              </button>
            </div>
            <p className="tc-map-legend-pop-sub">
              Semakin pekat warnanya menuju merah, semakin deras hujan yang terpantau satelit BMKG.
            </p>
            <ul className="tc-map-legend-list">
              {RAIN_PLAIN_LEVELS.map(level => (
                <li key={level.id}>
                  <span className="tc-map-legend-swatch" style={{background: level.color}} aria-hidden="true" />
                  <div>
                    <strong>{level.label}</strong>
                    <small>{level.tip}</small>
                  </div>
                </li>
              ))}
            </ul>
            {enabled && (
              <label className="tc-map-legend-opacity">
                <span>
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  Kejelasan warna hujan ({Math.round(opacity * 100)}%)
                </span>
                <input
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.05}
                  value={opacity}
                  onChange={event => onOpacity(Number(event.target.value))}
                />
              </label>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
