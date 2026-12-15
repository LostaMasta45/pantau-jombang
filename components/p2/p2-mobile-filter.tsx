'use client';

import {useRef} from 'react';
import {Drawer} from '@base-ui/react/drawer';
import {
  ArrowRight,
  Building2,
  Check,
  Grid2X2,
  MapPin,
  RotateCcw,
  Route,
  Signpost,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {healthFilters, type HealthFilter} from '@/lib/camera-health';
import '@/components/baru/mobile-camera-filter.css';

const categoryOptions = [
  {value: 'Semua', label: 'Semua lokasi', tone: 'all', Icon: Grid2X2},
  {value: 'Persimpangan', label: 'Persimpangan', tone: 'junction', Icon: Signpost},
  {value: 'Perbatasan', label: 'Perbatasan', tone: 'border', Icon: MapPin},
  {value: 'Jalan Perkotaan', label: 'Perkotaan', tone: 'road', Icon: Route},
  {value: 'Area Publik', label: 'Area publik', tone: 'public', Icon: Building2},
];

const statusMeta: Record<HealthFilter, {label: string; dot: string}> = {
  Semua: {label: 'Semua status', dot: 'all'},
  Tersambung: {label: 'Tersambung', dot: 'connected'},
  'Tidak tersambung': {label: 'Gangguan', dot: 'unavailable'},
  'Diduga macet': {label: 'Diduga macet', dot: 'frozen'},
  'Belum terverifikasi': {label: 'Belum dicek', dot: 'unknown'},
};

export function P2MobileFilter({
  open,
  onOpenChange,
  category,
  onCategoryChange,
  healthFilter,
  onHealthFilterChange,
  count,
  categoryCounts,
  healthCounts,
  activeFilterCount,
  onReset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  healthFilter: HealthFilter;
  onHealthFilterChange: (value: HealthFilter) => void;
  count: number;
  categoryCounts: Record<string, number>;
  healthCounts: Record<HealthFilter, number>;
  activeFilterCount: number;
  onReset: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
      <Drawer.Trigger
        className="p2-filter-trigger"
        data-active={activeFilterCount > 0 || undefined}
        aria-label={`Filter kamera${activeFilterCount > 0 ? `, ${activeFilterCount} filter aktif` : ''}`}
      >
        <SlidersHorizontal size={18} aria-hidden="true" />
        {activeFilterCount > 0 && (
          <span className="p2-filter-badge" aria-hidden="true">
            {activeFilterCount}
          </span>
        )}
      </Drawer.Trigger>

      <Drawer.Portal>
        <Drawer.Backdrop className="camera-filter-backdrop" />
        <Drawer.Viewport className="camera-filter-viewport">
          <Drawer.Popup className="camera-filter-sheet p2-filter-sheet" initialFocus={title}>
            <div className="camera-filter-grip" aria-hidden="true">
              <span />
            </div>

            <header className="p2-filter-heading">
              <div className="p2-filter-heading-copy">
                <Drawer.Title ref={title} tabIndex={-1}>
                  Filter Kamera
                </Drawer.Title>
                <Drawer.Description>
                  Status koneksi &amp; kategori lokasi
                </Drawer.Description>
              </div>
              <Drawer.Close className="p2-filter-close" aria-label="Tutup filter kamera">
                <X size={19} />
              </Drawer.Close>
            </header>

            <Drawer.Content className="camera-filter-scroll p2-filter-scroll">
              <fieldset className="p2-status-fieldset">
                <legend>Status CCTV</legend>
                <div className="p2-status-pills">
                  {healthFilters.map(value => {
                    const meta = statusMeta[value];
                    const selected = healthFilter === value;
                    return (
                      <label key={value} className="p2-status-pill" data-selected={selected} data-dot={meta.dot}>
                        <input
                          type="radio"
                          name="p2-health-filter"
                          value={value}
                          checked={selected}
                          onChange={() => onHealthFilterChange(value)}
                        />
                        {meta.dot !== 'all' && <span className="p2-dot" data-state={meta.dot} aria-hidden="true" />}
                        <span>{meta.label}</span>
                        <small>{healthCounts[value] ?? 0}</small>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="p2-category-fieldset">
                <legend>Kategori lokasi</legend>
                <div className="p2-category-grid">
                  {categoryOptions.map(({value, label, tone, Icon}) => {
                    const selected = category === value;
                    return (
                      <label
                        key={value}
                        className="p2-category-tile"
                        data-selected={selected}
                        data-cat={tone}
                        data-span={value === 'Semua' ? 'full' : undefined}
                      >
                        <input
                          type="radio"
                          name="p2-camera-category"
                          value={value}
                          checked={selected}
                          onChange={() => onCategoryChange(value)}
                        />
                        <span className="p2-category-tile-icon" aria-hidden="true">
                          <Icon size={17} strokeWidth={1.8} />
                        </span>
                        <span className="p2-category-tile-label">
                          {tone !== 'all' && <span className="p2-cat-dot" data-cat={tone} aria-hidden="true" />}
                          <strong>{label}</strong>
                        </span>
                        <span className="p2-category-tile-count">{categoryCounts[value] ?? 0}</span>
                        <span className="p2-category-tile-check" aria-hidden="true">
                          {selected && <Check size={12} strokeWidth={3} />}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </Drawer.Content>

            <footer className="camera-filter-footer p2-filter-footer">
              <div className="p2-filter-footer-actions">
                <button className="camera-filter-reset" type="button" onClick={onReset} disabled={activeFilterCount === 0}>
                  <RotateCcw size={15} />
                  Reset
                </button>
                <Drawer.Close className="camera-filter-apply">
                  Lihat {count} kamera
                  <ArrowRight size={17} />
                </Drawer.Close>
              </div>
            </footer>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
