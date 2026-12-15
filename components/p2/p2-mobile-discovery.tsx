'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Camera as CameraIcon,
  ChevronRight,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Route,
  Search,
  Signpost,
  Star,
  X,
} from 'lucide-react';
import type {Camera} from '@/lib/catalog';
import {CameraThumbnail} from '@/components/camera-thumbnail';
import {healthLabel, type CameraHealth, type CameraHealthMap, type HealthFilter} from '@/lib/camera-health';
import {P2MobileFilter} from './p2-mobile-filter';

const POPULAR_QUERIES = [
  'Ringin Contong',
  'Alun-alun',
  'Mojoagung',
  'Simpang RSUD',
  'Taman Informasi',
  'Sentra PKL',
];

const QUICK_CATEGORIES = [
  {value: 'Semua', label: 'Semua', Icon: null, tone: 'all'},
  {value: 'Persimpangan', label: 'Persimpangan', Icon: Signpost, tone: 'junction'},
  {value: 'Perbatasan', label: 'Perbatasan', Icon: MapPin, tone: 'border'},
  {value: 'Jalan Perkotaan', label: 'Perkotaan', Icon: Route, tone: 'road'},
  {value: 'Area Publik', label: 'Area Publik', Icon: Building2, tone: 'public'},
] as const;

function healthDotState(health?: CameraHealth) {
  if (!health || health.stale || health.status === 'unknown') return 'unknown';
  if (health.status === 'unavailable') return 'unavailable';
  if (health.status === 'rechecking' || health.freshness === 'suspected-frozen' || health.freshness === 'delayed') {
    return 'frozen';
  }
  return 'connected';
}

function HighlightText({text, query}: {text: string; query: string}) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;
  const lower = text.toLocaleLowerCase('id');
  const needle = clean.toLocaleLowerCase('id');
  const idx = lower.indexOf(needle);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="p2-match">{text.slice(idx, idx + clean.length)}</mark>
      {text.slice(idx + clean.length)}
    </>
  );
}

export function P2MobileDiscovery({
  cameras,
  filtered,
  health,
  favorites,
  onlyFavorites,
  view,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  healthFilter,
  onHealthFilterChange,
  filterOpen,
  onFilterOpenChange,
  categoryCounts,
  healthCounts,
  sourceNotice,
  onSelectCamera,
  onToggleFavorite,
  onChangeView,
  onReset,
}: {
  cameras: Camera[];
  filtered: Camera[];
  health: CameraHealthMap;
  favorites: number[];
  onlyFavorites: boolean;
  view: 'map' | 'list';
  query: string;
  onQueryChange: (value: string) => void;
  category: string;
  onCategoryChange: (value: string) => void;
  healthFilter: HealthFilter;
  onHealthFilterChange: (value: HealthFilter) => void;
  filterOpen: boolean;
  onFilterOpenChange: (open: boolean) => void;
  categoryCounts: Record<string, number>;
  healthCounts: Record<HealthFilter, number>;
  sourceNotice: string;
  onSelectCamera: (camera: Camera) => void;
  onToggleFavorite: (id: number) => void;
  onChangeView: (next: 'map' | 'list', favorite?: boolean) => void;
  onReset: () => void;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchOnlyOnline, setSearchOnlyOnline] = useState(false);
  const [dismissedNotice, setDismissedNotice] = useState('');
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const triggerInputRef = useRef<HTMLInputElement>(null);
  const visibleSourceNotice = sourceNotice && sourceNotice !== dismissedNotice ? sourceNotice : '';

  const activeFilterCount = (category !== 'Semua' ? 1 : 0) + (healthFilter !== 'Semua' ? 1 : 0);
  const onlineCount = healthCounts.Tersambung ?? 0;

  // Instant search matches across ALL cameras (respecting favorites when in favorites tab)
  // so typing in search ALWAYS surfaces immediate, helpful results even if a narrow chip was on.
  const searchResults = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('id');
    let pool = onlyFavorites ? cameras.filter(c => favorites.includes(c.id)) : cameras;
    if (searchOnlyOnline) {
      pool = pool.filter(c => healthDotState(health[c.id]) === 'connected');
    }
    if (!term) return pool.slice(0, 10);
    return pool
      .filter(camera =>
        `${camera.name} ${camera.aliases.join(' ')} ${camera.category} ${camera.id} ${camera.monitorId}`
          .toLocaleLowerCase('id')
          .includes(term),
      )
      .sort((a, b) => {
        const aStarts = a.name.toLocaleLowerCase('id').startsWith(term) ? 0 : 1;
        const bStarts = b.name.toLocaleLowerCase('id').startsWith(term) ? 0 : 1;
        return aStarts - bStarts || a.name.localeCompare(b.name, 'id');
      });
  }, [cameras, favorites, health, onlyFavorites, query, searchOnlyOnline]);

  const favoriteCameras = useMemo(
    () => cameras.filter(c => favorites.includes(c.id)).slice(0, 6),
    [cameras, favorites],
  );

  useEffect(() => {
    if (!searchOpen) return;
    const frame = requestAnimationFrame(() => overlayInputRef.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
    };
  }, [searchOpen]);

  function openSearch() {
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
    triggerInputRef.current?.blur();
  }

  function pickCamera(camera: Camera) {
    setSearchOpen(false);
    onSelectCamera(camera);
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!searchResults.length) return;
    if (searchResults.length === 1) {
      pickCamera(searchResults[0]);
      return;
    }
    // If user typed a query and hits Search on keyboard, show top result or filtered list
    if (query.trim()) {
      pickCamera(searchResults[0]);
    }
  }

  return (
    <>
      <section
        className="p2-mobile-discovery"
        data-view={view}
        aria-label="Pencarian dan filter kamera"
      >
        {/* Row 1: Single Floating Glass Search Pill */}
        <div className="p2-search-pill">
          <button
            type="button"
            className="p2-search-trigger"
            onClick={openSearch}
            aria-label="Buka pencarian kamera"
          >
            <Search size={18} className="p2-search-icon" aria-hidden="true" />
            <span className={query ? 'p2-search-value' : 'p2-search-placeholder'}>
              {query || (onlyFavorites ? 'Cari kamera favorit...' : 'Cari lokasi atau CCTV...')}
            </span>
          </button>

          {query ? (
            <button
              type="button"
              className="p2-pill-clear"
              aria-label="Hapus pencarian"
              onClick={() => onQueryChange('')}
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : (
            <span className="p2-count-badge" aria-live="polite" title={`${filtered.length} kamera tampil`}>
              {filtered.length}
            </span>
          )}

          <span className="p2-pill-divider" aria-hidden="true" />

          <P2MobileFilter
            open={filterOpen}
            onOpenChange={onFilterOpenChange}
            category={category}
            onCategoryChange={onCategoryChange}
            healthFilter={healthFilter}
            onHealthFilterChange={onHealthFilterChange}
            count={filtered.length}
            categoryCounts={categoryCounts}
            healthCounts={healthCounts}
            activeFilterCount={activeFilterCount}
            onReset={onReset}
          />
        </div>

        {/* Row 2: Translucent Horizontal Quick Filter Chips */}
        <div className="p2-chip-rail" role="toolbar" aria-label="Filter cepat kamera">
          {/* Quick 1-tap Online toggle chip */}
          <button
            type="button"
            className="p2-chip p2-chip-online"
            data-active={healthFilter === 'Tersambung' || undefined}
            aria-pressed={healthFilter === 'Tersambung'}
            onClick={() =>
              onHealthFilterChange(healthFilter === 'Tersambung' ? 'Semua' : 'Tersambung')
            }
          >
            <span className="p2-dot" data-state="connected" aria-hidden="true" />
            <span>Aktif</span>
            {onlineCount > 0 && <small>{onlineCount}</small>}
          </button>

          {/* If user selected another non-default health filter from sheet, show removable chip */}
          {healthFilter !== 'Semua' && healthFilter !== 'Tersambung' && (
            <button
              type="button"
              className="p2-chip p2-chip-active-filter"
              data-active="true"
              onClick={() => onHealthFilterChange('Semua')}
              aria-label={`Hapus filter status ${healthFilter}`}
            >
              <span>{healthFilter}</span>
              <X size={13} aria-hidden="true" />
            </button>
          )}

          {/* Category quick chips with subtle map-pin color key */}
          {QUICK_CATEGORIES.map(({value, label, Icon, tone}) => {
            const active = category === value;
            return (
              <button
                key={value}
                type="button"
                className="p2-chip"
                data-active={active || undefined}
                data-cat={tone}
                aria-pressed={active}
                onClick={() => onCategoryChange(value)}
              >
                {tone !== 'all' && <span className="p2-cat-dot" data-cat={tone} aria-hidden="true" />}
                {Icon && <Icon size={13} aria-hidden="true" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {visibleSourceNotice && (
          <div className="p2-source-pill" role="status">
            <span>{visibleSourceNotice}</span>
            <button
              type="button"
              className="p2-source-pill-close"
              aria-label="Tutup pemberitahuan"
              onClick={() => setDismissedNotice(visibleSourceNotice)}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Instant Full-Screen Native Search Overlay (portalled to body so it always renders above header & bottom dock) */}
      {searchOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="p2-search-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian kamera CCTV Jombang"
          >
            <div className="p2-search-overlay-top">
              <form className="p2-search-overlay-header" onSubmit={handleSearchSubmit}>
                <button
                  type="button"
                  className="p2-overlay-back"
                  onClick={closeSearch}
                  aria-label="Kembali ke peta"
                >
                  <ArrowLeft size={20} aria-hidden="true" />
                </button>
                <div className="p2-overlay-input-wrap">
                  <Search size={17} className="p2-overlay-search-icon" aria-hidden="true" />
                  <input
                    ref={overlayInputRef}
                    type="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    autoFocus
                    value={query}
                    maxLength={120}
                    onChange={event => onQueryChange(event.target.value)}
                    placeholder="Cari jalan, simpang, atau nomor CCTV..."
                    aria-label="Ketik nama lokasi atau nomor kamera"
                  />
                  {query && (
                    <button
                      type="button"
                      className="p2-overlay-clear"
                      aria-label="Hapus kata kunci"
                      onClick={() => {
                        onQueryChange('');
                        overlayInputRef.current?.focus();
                      }}
                    >
                      <X size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </form>

              <div className="p2-overlay-subbar">
                <button
                  type="button"
                  className="p2-overlay-filter-chip"
                  data-active={!searchOnlyOnline || undefined}
                  aria-pressed={!searchOnlyOnline}
                  onClick={() => setSearchOnlyOnline(false)}
                >
                  Semua ({onlyFavorites ? favorites.length : cameras.length})
                </button>
                <button
                  type="button"
                  className="p2-overlay-filter-chip"
                  data-active={searchOnlyOnline || undefined}
                  aria-pressed={searchOnlyOnline}
                  onClick={() => setSearchOnlyOnline(v => !v)}
                >
                  <span className="p2-dot" data-state="connected" aria-hidden="true" />
                  <span>Aktif saja{onlineCount > 0 ? ` (${onlineCount})` : ''}</span>
                </button>
                {query.trim() && (
                  <button
                    type="button"
                    className="p2-overlay-map-chip"
                    onClick={() => {
                      setSearchOpen(false);
                      onChangeView('map', onlyFavorites);
                    }}
                  >
                    <MapIcon size={13} aria-hidden="true" />
                    <span>Di peta</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p2-search-overlay-body">
              {!query.trim() ? (
                <>
                  <div className="p2-search-section">
                    <div className="p2-search-section-head">
                      <span>PENCARIAN CEPAT</span>
                    </div>
                    <div className="p2-popular-chips">
                      {POPULAR_QUERIES.map(term => (
                        <button
                          key={term}
                          type="button"
                          className="p2-popular-chip"
                          onClick={() => {
                            onQueryChange(term);
                            overlayInputRef.current?.focus();
                          }}
                        >
                          <Search size={13} aria-hidden="true" />
                          <span>{term}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {favoriteCameras.length > 0 && (
                    <div className="p2-search-section">
                      <div className="p2-search-section-head">
                        <span>FAVORIT KAMU</span>
                        <small>{favoriteCameras.length} tersimpan</small>
                      </div>
                      <ul className="p2-result-list">
                        {favoriteCameras.map(camera => {
                          const camHealth = health[camera.id];
                          const state = healthDotState(camHealth);
                          return (
                            <li key={camera.id} className="p2-result-item">
                              <button
                                type="button"
                                className="p2-result-main"
                                onClick={() => pickCamera(camera)}
                              >
                                <span className="p2-result-thumb">
                                  <CameraThumbnail camera={camera} row />
                                  <span className="p2-thumb-dot" data-state={state} aria-hidden="true" />
                                </span>
                                <span className="p2-result-copy">
                                  <strong>{camera.name}</strong>
                                  <small>
                                    <span className="p2-inline-status" data-state={state}>
                                      {healthLabel(camHealth)}
                                    </span>{' '}
                                    · {camera.category}
                                  </small>
                                </span>
                                <ChevronRight size={16} className="p2-result-chevron" aria-hidden="true" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  <div className="p2-search-section">
                    <div className="p2-search-section-head">
                      <span>SUDUT POPULER JOMBANG</span>
                      <button
                        type="button"
                        className="p2-section-link"
                        onClick={() => {
                          setSearchOpen(false);
                          onChangeView('list', onlyFavorites);
                        }}
                      >
                        Lihat semua ({cameras.length})
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <ul className="p2-result-list">
                      {searchResults.map(camera => {
                        const camHealth = health[camera.id];
                        const state = healthDotState(camHealth);
                        const isFav = favorites.includes(camera.id);
                        return (
                          <li key={camera.id} className="p2-result-item">
                            <button
                              type="button"
                              className="p2-result-main"
                              onClick={() => pickCamera(camera)}
                            >
                              <span className="p2-result-thumb">
                                <CameraThumbnail camera={camera} row />
                                <span className="p2-thumb-dot" data-state={state} aria-hidden="true" />
                              </span>
                              <span className="p2-result-copy">
                                <strong>{camera.name}</strong>
                                <small>
                                  <span className="p2-inline-status" data-state={state}>
                                    {healthLabel(camHealth)}
                                  </span>{' '}
                                  · {camera.category} · CAM {String(camera.monitorId).padStart(2, '0')}
                                </small>
                              </span>
                              <ChevronRight size={16} className="p2-result-chevron" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={`p2-result-fav ${isFav ? 'is-favorite' : ''}`}
                              aria-label={`${isFav ? 'Hapus' : 'Simpan'} favorit ${camera.name}`}
                              aria-pressed={isFav}
                              onClick={() => onToggleFavorite(camera.id)}
                            >
                              <Star size={16} fill={isFav ? 'currentColor' : 'none'} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </>
              ) : (
                <div className="p2-search-section">
                  <div className="p2-search-section-head">
                    <span role="status" aria-live="polite">
                      {searchResults.length > 0
                        ? `${searchResults.length} KAMERA DITEMUKAN`
                        : 'TIDAK ADA HASIL'}
                    </span>
                    {searchResults.length > 1 && (
                      <button
                        type="button"
                        className="p2-section-link"
                        onClick={() => {
                          setSearchOpen(false);
                          onChangeView('list', onlyFavorites);
                        }}
                      >
                        Lihat di daftar
                        <LayoutGrid size={13} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {searchResults.length > 0 ? (
                    <ul className="p2-result-list">
                      {searchResults.map(camera => {
                        const camHealth = health[camera.id];
                        const state = healthDotState(camHealth);
                        const isFav = favorites.includes(camera.id);
                        return (
                          <li key={camera.id} className="p2-result-item">
                            <button
                              type="button"
                              className="p2-result-main"
                              onClick={() => pickCamera(camera)}
                            >
                              <span className="p2-result-thumb">
                                <CameraThumbnail camera={camera} row />
                                <span className="p2-thumb-dot" data-state={state} aria-hidden="true" />
                              </span>
                                <span className="p2-result-copy">
                                  <strong>
                                    <HighlightText text={camera.name} query={query} />
                                  </strong>
                                  <small>
                                    <span className="p2-inline-status" data-state={state}>
                                      {healthLabel(camHealth)}
                                    </span>{' '}
                                    · {camera.category} · CAM {String(camera.monitorId).padStart(2, '0')}
                                  </small>
                                </span>
                              <ChevronRight size={16} className="p2-result-chevron" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className={`p2-result-fav ${isFav ? 'is-favorite' : ''}`}
                              aria-label={`${isFav ? 'Hapus' : 'Simpan'} favorit ${camera.name}`}
                              aria-pressed={isFav}
                              onClick={() => onToggleFavorite(camera.id)}
                            >
                              <Star size={16} fill={isFav ? 'currentColor' : 'none'} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="p2-search-empty">
                      <span className="p2-search-empty-icon" aria-hidden="true">
                        <CameraIcon size={24} />
                      </span>
                      <strong>Belum ada lokasi &ldquo;{query}&rdquo;</strong>
                      <p>Coba nama jalan lain seperti Ringin Contong, Alun-alun, atau Mojoagung.</p>
                      <button
                        type="button"
                        className="p2-search-empty-reset"
                        onClick={() => {
                          onQueryChange('');
                          setSearchOnlyOnline(false);
                          overlayInputRef.current?.focus();
                        }}
                      >
                        Hapus pencarian
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
