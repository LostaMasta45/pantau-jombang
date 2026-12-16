'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Collapsible} from 'radix-ui';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CloudRain,
  Info,
  LayoutGrid,
  Map,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Star,
  X,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle} from '@/components/ui/dialog';
import {CategorySelect, ExplorerTip, ExplorerTooltip} from '@/components/ui/explorer-controls';
import {MapInitialView} from '@/components/baru/map-initial-view';
import {CameraGalleryCard, CameraRow} from '@/components/baru/camera-card';
import {useCameraHealth} from '@/components/baru/use-camera-health';
import {useExplorerMobileNav, type MobileTab} from '@/components/mobile-nav';
import {ThemeToggle} from '@/components/theme-toggle';
import {BrandLogo} from '@/components/brand-logo';
import {PrivacyButton} from '@/components/visitor-analytics';
import {MapLoading, useMapEntry} from '@/components/map-loading';
import {CameraPlayer} from '@/components/baru/camera-player';
import type {Camera} from '@/lib/catalog';
import {CameraHealthDetail, HealthBadge} from '@/components/camera-health-status';
import {healthFilters, matchesHealth, type HealthFilter} from '@/lib/camera-health';
import type {CameraLeaveGuard} from '@/components/baru/use-camera-recording';
import {P2MobileDiscovery} from './p2-mobile-discovery';

const MapView = dynamic(() => import('@/components/baru/camera-map'), {loading: () => null});
const CameraWeather = dynamic(() =>
  import('@/components/weather/camera-weather').then(module => module.CameraWeather),
);
const RadarSummaryDialog = dynamic(() =>
  import('@/components/weather/radar-summary-dialog').then(module => module.RadarSummaryDialog),
);
const CameraDetailPanel = dynamic(
  () => import('@/components/camera-detail-panel').then(module => module.CameraDetailPanel),
  {
    loading: () => (
      <aside className="camera-detail" aria-busy="true">
        <p role="status">Menyiapkan detail kamera…</p>
      </aside>
    ),
  },
);

const CATEGORIES = ['Semua', 'Area Publik', 'Persimpangan', 'Perbatasan', 'Jalan Perkotaan'];
const FAVORITES_KEY = 'pantau-jombang:favorites:v1';

function CameraSearch({
  query,
  onChange,
  className = '',
}: {
  query: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={`search-wrap ${className}`}>
      <Search size={18} aria-hidden="true" />
      <Input
        ref={input}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={query}
        maxLength={120}
        onChange={event => onChange(event.target.value)}
        placeholder="Cari lokasi atau nomor kamera"
        aria-label="Cari lokasi atau nomor kamera"
      />
      {query && (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Hapus pencarian"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X size={17} />
        </Button>
      )}
    </div>
  );
}

function DataNotes({total, mapped}: {total: number; mapped: number}) {
  return (
    <div className="explorer-data-notes">
      <strong>Tentang kamera dan peta</strong>
      <p>
        {total === mapped
          ? `${total} kamera publik · seluruh ${mapped} titik terpetakan di peta.`
          : `${total} kamera publik · ${mapped} titik peta · ${total - mapped} kamera tanpa titik pasti.`}
      </p>
      <p>
        Koordinat mengikuti katalog sumber Diskominfo serta pemetaan referensi area (OpenStreetMap).
      </p>
      <p>
        Foto sampul berlabel arsip atau foto area, bukan kondisi live. Tayangan dan kualitas koneksi
        mengikuti ketersediaan sumber.
      </p>
      <p>
        <Link href="/privasi">Informasi privasi</Link> · <PrivacyButton />
      </p>
    </div>
  );
}

export function P2Viewer({
  cameras,
  initialView = 'map',
  defaultView = initialView,
  initialCameraId = null,
  desktopList = false,
}: {
  cameras: Camera[];
  initialView?: 'map' | 'list';
  defaultView?: 'map' | 'list';
  initialCameraId?: number | null;
  desktopList?: boolean;
}) {
  const router = useRouter();
  const captureGuard = useRef<CameraLeaveGuard | null>(null);
  const leaveCamera = useCallback((action: () => void) => {
    const guard = captureGuard.current;
    if (guard) guard(action);
    else action();
  }, []);

  const [selectedId, setSelectedId] = useState<number | null>(
    cameras.some(camera => camera.id === initialCameraId) ? initialCameraId : null,
  );
  const [view, setView] = useState<'map' | 'list'>(initialView);
  const [presentation, setPresentation] = useState<'compact' | 'focus'>('compact');
  const [playerFullscreen, setPlayerFullscreen] = useState(false);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState('Semua');
  const [healthFilter, setHealthFilter] = useState<HealthFilter>('Semua');
  const {health, report: reportHealth, source, workerState, dataOrigin, error: healthError, playerFailed} =
    useCameraHealth(cameras, true);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [ready, setReady] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [radarOpen, setRadarOpen] = useState(false);
  const [weatherCameraId, setWeatherCameraId] = useState<number | null>(null);
  const radarTrigger = useRef<HTMLElement | null>(null);
  const openRadar = useCallback(() => {
    radarTrigger.current =
      explorer.current?.querySelector<HTMLElement>('.weather-radar-trigger') ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setRadarOpen(true);
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [desktop, setDesktop] = useState(false);
  const desktopListActive = desktopList && view === 'list';
  const splitDesktop = desktop && desktopListActive;
  const showSidebar = sidebarOpen || splitDesktop;
  const gallery = useRef<HTMLDivElement>(null);
  const galleryScroll = useRef(0);
  const [mapReady, setMapReady] = useState(false);
  const [, setMapCameraIds] = useState<number[]>([]);
  const {loading: mapLoading, leaving: mapLeaving, dismiss: dismissMapEntry} = useMapEntry(
    view === 'map',
    mapReady,
  );
  const onMapReady = useCallback(() => setMapReady(true), []);
  const onMapViewport = useCallback(
    (ids: number[]) =>
      setMapCameraIds(previous =>
        previous.length === ids.length && previous.every((id, index) => id === ids[index])
          ? previous
          : ids,
      ),
    [],
  );

  const panelTrigger = useRef<HTMLButtonElement>(null);
  const [hasViewedMap, setHasViewedMap] = useState(initialView === 'map');
  const [notice, setNotice] = useState('');
  const [entrance, setEntrance] = useState(false);
  const explorer = useRef<HTMLDivElement>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const cameraList = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const homeButton = useRef<HTMLButtonElement>(null);
  const lastPointer = useRef(false);

  const selected = cameras.find(camera => camera.id === selectedId) || null;
  const mapped = useMemo(() => cameras.filter(camera => camera.position).length, [cameras]);

  const filtered = useMemo(
    () =>
      cameras.filter(
        camera =>
          matchesHealth(health[camera.id], healthFilter) &&
          (category === 'Semua' || camera.category === category) &&
          (!onlyFavorites || favorites.includes(camera.id)) &&
          `${camera.name} ${camera.aliases.join(' ')} ${camera.id} ${camera.monitorId}`
            .toLocaleLowerCase('id')
            .includes(deferredQuery.toLocaleLowerCase('id')),
      ),
    [cameras, category, onlyFavorites, favorites, deferredQuery, health, healthFilter],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(CATEGORIES.map(value => [value, 0]));
    const term = deferredQuery.toLocaleLowerCase('id');
    for (const camera of cameras) {
      if (!matchesHealth(health[camera.id], healthFilter)) continue;
      if (onlyFavorites && !favorites.includes(camera.id)) continue;
      if (
        ![camera.name, ...camera.aliases, String(camera.id), String(camera.monitorId)]
          .join(' ')
          .toLocaleLowerCase('id')
          .includes(term)
      ) {
        continue;
      }
      counts.Semua++;
      counts[camera.category] = (counts[camera.category] || 0) + 1;
    }
    return counts;
  }, [cameras, deferredQuery, onlyFavorites, favorites, health, healthFilter]);

  const healthCounts = useMemo(() => {
    const counts = Object.fromEntries(healthFilters.map(value => [value, 0])) as Record<
      HealthFilter,
      number
    >;
    const term = deferredQuery.toLocaleLowerCase('id');
    for (const camera of cameras) {
      if (category !== 'Semua' && camera.category !== category) continue;
      if (onlyFavorites && !favorites.includes(camera.id)) continue;
      if (
        ![camera.name, ...camera.aliases, String(camera.id), String(camera.monitorId)]
          .join(' ')
          .toLocaleLowerCase('id')
          .includes(term)
      ) {
        continue;
      }
      for (const hf of healthFilters) {
        if (matchesHealth(health[camera.id], hf)) counts[hf]++;
      }
    }
    return counts;
  }, [cameras, category, deferredQuery, onlyFavorites, favorites, health]);

  const focusDetailHeading = useCallback((heading: HTMLHeadingElement | null) => {
    detailHeading.current = heading;
    heading?.focus({preventScroll: true});
  }, []);

  useEffect(() => {
    if (!ready || view !== 'map' || hasViewedMap) return;
    setHasViewedMap(true);
  }, [ready, view, hasViewedMap]);

  useEffect(() => {
    const mobile = window.matchMedia('(max-width:899px)');
    const viewport = window.visualViewport;
    const update = () => {
      setDesktop(!mobile.matches);
      const element = explorer.current;
      if (!element) return;
      if (!mobile.matches) {
        element.style.removeProperty('--explorer-viewport-height');
        setFilterOpen(false);
        return;
      }
      if (viewport && viewport.scale === 1) {
        element.style.setProperty('--explorer-viewport-height', `${Math.round(viewport.height)}px`);
      }
    };
    update();
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    mobile.addEventListener('change', update);
    return () => {
      viewport?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      mobile.removeEventListener('change', update);
    };
  }, []);

  useLayoutEffect(() => {
    function readLocation() {
      const params = new URLSearchParams(window.location.search);
      const id = Number(params.get('camera'));
      const requestedView = params.get('view');
      const listed = cameras.some(camera => camera.id === id);
      setSelectedId(listed ? id : null);
      if (id && !listed) setNotice('Lokasi ini tidak tercantum di katalog Kominfo saat ini.');
      setCategory(CATEGORIES.includes(params.get('category') || '') ? params.get('category')! : 'Semua');
      setView(requestedView === 'list' || requestedView === 'map' ? requestedView : defaultView);
      setOnlyFavorites(params.get('favorites') === '1');
      setQuery((params.get('q') || '').slice(0, 120));
      setRadarOpen(params.get('radar') === '1');
    }
    readLocation();
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      if (Array.isArray(saved)) {
        setFavorites(saved.filter(id => Number.isInteger(id) && cameras.some(camera => camera.id === id)));
      }
    } catch {
      /* ignore */
    }
    setReady(true);
    window.addEventListener('popstate', readLocation);
    return () => window.removeEventListener('popstate', readLocation);
  }, [cameras, defaultView]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      /* ignore */
    }
  }, [favorites, ready]);

  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    url.search = '';
    if (selectedId) url.searchParams.set('camera', String(selectedId));
    if (category !== 'Semua') url.searchParams.set('category', category);
    if (view !== defaultView) url.searchParams.set('view', view);
    if (onlyFavorites) url.searchParams.set('favorites', '1');
    if (query) url.searchParams.set('q', query);
    if (radarOpen) url.searchParams.set('radar', '1');
    window.history.replaceState(null, '', url.pathname + url.search);
  }, [selectedId, category, view, query, onlyFavorites, ready, radarOpen, defaultView]);

  useEffect(() => {
    if (selectedId) {
      detailHeading.current?.focus({preventScroll: true});
      cameraList.current
        ?.querySelector('.camera-row.active')
        ?.scrollIntoView({block: 'nearest', behavior: 'auto'});
    }
  }, [selectedId]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  const closePanel = useCallback(
    () =>
      leaveCamera(() => {
        setPlayerFullscreen(false);
        setSelectedId(null);
        setPresentation('compact');
        requestAnimationFrame(() => {
          if (splitDesktop && gallery.current) gallery.current.scrollTop = galleryScroll.current;
          const target = returnFocus.current;
          const galleryTarget =
            splitDesktop &&
            gallery.current?.querySelector<HTMLElement>(`[data-camera-id="${selectedId}"] .gallery-select`);
          if (target?.isConnected && target.getBoundingClientRect().width) {
            target.focus({preventScroll: true});
          } else if (galleryTarget) {
            galleryTarget.focus({preventScroll: true});
          } else if (homeButton.current?.getBoundingClientRect().width) {
            homeButton.current.focus();
          } else {
            document.querySelector<HTMLElement>('.floating-dock-map')?.focus({preventScroll: true});
          }
        });
      }),
    [leaveCamera, selectedId, splitDesktop],
  );

  const select = useCallback(
    (camera: Camera) =>
      leaveCamera(() => {
        if (splitDesktop && !selectedId) galleryScroll.current = gallery.current?.scrollTop ?? 0;
        dismissMapEntry();
        returnFocus.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setEntrance(lastPointer.current);
        setPlayerFullscreen(false);
        setPresentation('compact');
        setSelectedId(camera.id);
      }),
    [dismissMapEntry, leaveCamera, selectedId, splitDesktop],
  );

  const toggleFavorite = useCallback(
    (id: number) => {
      const exists = favorites.includes(id);
      setFavorites(items => (items.includes(id) ? items.filter(value => value !== id) : [...items, id]));
      setNotice(exists ? 'Kamera dihapus dari favorit' : 'Kamera disimpan ke favorit');
    },
    [favorites],
  );

  const changeView = useCallback(
    (next: 'map' | 'list', favorite = false) =>
      leaveCamera(() => {
        setPlayerFullscreen(false);
        setSelectedId(null);
        setPresentation('compact');
        setInfoOpen(false);
        setView(next);
        setOnlyFavorites(favorite);
      }),
    [leaveCamera],
  );

  const navigateWithCapture = (event: {preventDefault: () => void}, href: string) => {
    if (!captureGuard.current) return;
    event.preventDefault();
    leaveCamera(() => router.push(href));
  };

  const changeMobileTab = useCallback(
    (tab: MobileTab) => {
      if (tab === 'info') setInfoOpen(true);
      else if (tab === 'map') changeView('map');
      else startTransition(() => changeView('list', tab === 'favorites'));
    },
    [changeView],
  );

  const [landscapeCompact, setLandscapeCompact] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 899px) and (max-height: 520px)');
    const sync = () => setLandscapeCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useExplorerMobileNav({
    active: infoOpen ? 'info' : onlyFavorites ? 'favorites' : view,
    onChange: changeMobileTab,
    hidden: !!selected && (presentation === 'focus' || playerFullscreen || landscapeCompact),
    loading: mapLoading,
  });

  function toggleSidebar(open: boolean) {
    setSidebarOpen(open);
    requestAnimationFrame(() => {
      if (open) cameraList.current?.closest('aside')?.querySelector<HTMLInputElement>('input')?.focus();
      else panelTrigger.current?.focus();
    });
  }

  function resetFilters() {
    setQuery('');
    setCategory('Semua');
    setHealthFilter('Semua');
  }

  const healthSelect = (
    <label className="health-filter">
      Status CCTV
      <select value={healthFilter} onChange={event => setHealthFilter(event.target.value as HealthFilter)}>
        {healthFilters.map(value => (
          <option key={value}>{value}</option>
        ))}
      </select>
    </label>
  );

  const [settledHealthError, setSettledHealthError] = useState('');
  useEffect(() => {
    if (!healthError) {
      setSettledHealthError('');
      return;
    }
    const timer = setTimeout(() => setSettledHealthError(healthError), 3500);
    return () => clearTimeout(timer);
  }, [healthError]);

  const sourceNotice =
    settledHealthError ||
    (source?.state === 'interrupted'
      ? source.reason === 'authentication'
        ? 'Sumber CCTV publik Diskominfo sedang membatasi akses (403). Status menunggu sumber pulih.'
        : 'Sumber CCTV sedang mengalami gangguan bersama.'
      : workerState === 'stopped'
        ? 'Monitoring terhenti sementara.'
        : '');

  const empty = (
    <div className="explorer-empty">
      <span className="empty-symbol">
        {onlyFavorites && !favorites.length ? <Star size={27} /> : <Search size={27} />}
      </span>
      <h3>{onlyFavorites && !favorites.length ? 'Kamera pilihanmu, di sini.' : 'Belum ada kamera yang cocok'}</h3>
      <p>
        {onlyFavorites && !favorites.length
          ? 'Simpan lokasi dengan tombol bintang agar mudah ditemukan kembali.'
          : 'Coba nama lokasi lain atau hapus filter yang sedang digunakan.'}
      </p>
      <Button
        variant="outline"
        onClick={() => {
          resetFilters();
          if (onlyFavorites && !favorites.length) changeView('map');
        }}
      >
        {onlyFavorites && !favorites.length ? 'Jelajahi kamera' : 'Hapus filter'}
        <ArrowRight size={15} />
      </Button>
    </div>
  );

  const healthDetail = selected && (
    <CameraHealthDetail
      compact={!desktop}
      camera={selected}
      cameras={cameras}
      health={health}
      failed={playerFailed === selected.id}
      fromProduction={dataOrigin === 'production'}
      onSelect={select}
    />
  );

  return (
    <ExplorerTooltip.Provider delayDuration={450} skipDelayDuration={250}>
      {mapLoading && <MapLoading leaving={mapLeaving} onSkip={dismissMapEntry} />}
      <div
        ref={explorer}
        className="explorer-app explorer-desktop-upgrade floating-workspace p2-explorer"
        data-desktop-list={desktopListActive || undefined}
        data-map-loading={mapLoading || undefined}
        aria-busy={mapLoading || undefined}
        inert={desktop && mapLoading}
        data-ready={ready || undefined}
        data-sidebar={showSidebar ? 'open' : 'closed'}
        data-view={view}
        data-panel={selected ? 'open' : 'closed'}
        data-presentation={presentation}
        data-fullscreen={playerFullscreen ? 'true' : undefined}
        data-keyboard={!lastPointer.current || undefined}
        onPointerDownCapture={() => {
          lastPointer.current = true;
        }}
        onKeyDownCapture={() => {
          lastPointer.current = false;
        }}
      >
        <a
          href="#camera-list"
          className="skip-link"
          onClick={event => {
            event.preventDefault();
            if (splitDesktop) {
              (selected ? cameraList.current : gallery.current)?.focus();
              return;
            }
            if (window.matchMedia('(max-width:899px)').matches) changeView('list');
            else setSidebarOpen(true);
            requestAnimationFrame(() => cameraList.current?.focus());
          }}
        >
          Langsung ke daftar kamera
        </a>

        <header className="app-header">
          <Link
            className="site-brand-link floating-brand"
            href="/"
            aria-label="Pantau Jombang, beranda"
            onNavigate={event => navigateWithCapture(event, '/')}
          >
            <BrandLogo size="compact" noTagline />
            <span className="floating-brand-caption">
              <span>PRATINJAU /P2</span>
              Jombang, Jawa Timur
            </span>
          </Link>
          <nav className="view-switch" aria-label="Tampilan kamera">
            <span
              className="floating-tab-indicator"
              style={{transform: `translateX(${onlyFavorites ? 200 : view === 'list' ? 100 : 0}%)`}}
              aria-hidden="true"
            />
            <Button
              ref={homeButton}
              variant="ghost"
              aria-pressed={view === 'map' && !onlyFavorites}
              className={view === 'map' && !onlyFavorites ? 'active' : ''}
              onClick={() => changeView('map')}
            >
              <Map size={17} />
              Peta
            </Button>
            <Button
              variant="ghost"
              aria-pressed={view === 'list' && !onlyFavorites}
              className={view === 'list' && !onlyFavorites ? 'active' : ''}
              onClick={() => changeView('list')}
            >
              <LayoutGrid size={17} />
              Daftar
            </Button>
            <Button
              variant="ghost"
              aria-pressed={onlyFavorites}
              className={onlyFavorites ? 'active' : ''}
              onClick={() => changeView('list', true)}
            >
              <Star size={17} />
              Favorit<span className="favorite-count">{favorites.length}</span>
            </Button>
          </nav>
          <div className="header-actions">
            <Link
              href="/cuaca"
              className="explorer-weather-link"
              aria-label="Cuaca Jombang"
              onNavigate={event => navigateWithCapture(event, '/cuaca')}
            >
              <CloudRain size={17} />
              <span>Cuaca</span>
            </Link>
            <ThemeToggle />
            <ExplorerTip label="Tentang kamera dan peta">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Tentang kamera dan peta"
                onClick={() => setInfoOpen(true)}
              >
                <Info size={18} />
              </Button>
            </ExplorerTip>
          </div>
        </header>

        <main className="explorer-workspace">
          {/* Native Mobile Floating Glass Top Bar + Quick Chips + Instant Search */}
          <P2MobileDiscovery
            cameras={cameras}
            filtered={filtered}
            health={health}
            favorites={favorites}
            onlyFavorites={onlyFavorites}
            view={view}
            query={query}
            onQueryChange={setQuery}
            category={category}
            onCategoryChange={setCategory}
            healthFilter={healthFilter}
            onHealthFilterChange={setHealthFilter}
            filterOpen={filterOpen}
            onFilterOpenChange={setFilterOpen}
            categoryCounts={categoryCounts}
            healthCounts={healthCounts}
            sourceNotice={sourceNotice}
            onSelectCamera={select}
            onToggleFavorite={toggleFavorite}
            onChangeView={changeView}
            onReset={resetFilters}
          />

          <button
            ref={panelTrigger}
            type="button"
            className="floating-panel-trigger"
            aria-controls="floating-camera-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => toggleSidebar(true)}
          >
            <PanelLeftOpen size={18} />
            <span>Jelajahi lokasi</span>
            <span className="floating-trigger-count">{filtered.length}</span>
          </button>

          <aside
            id="floating-camera-sidebar"
            className="explorer-sidebar"
            aria-label="Daftar lokasi kamera"
            inert={desktop && !showSidebar}
            aria-hidden={desktop && !showSidebar}
          >
            <div className="sidebar-intro">
              <div className="floating-panel-topline">
                <p className="eyebrow">
                  <span />
                  KOTAMU, DALAM PANDANGAN
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="floating-collapse"
                  aria-label="Ciutkan panel lokasi"
                  aria-controls="floating-camera-sidebar"
                  aria-expanded={sidebarOpen}
                  onClick={() => toggleSidebar(false)}
                >
                  <PanelLeftClose size={18} />
                </Button>
              </div>
              <h1>
                {splitDesktop
                  ? onlyFavorites
                    ? 'Kamera favorit'
                    : 'Daftar kamera'
                  : onlyFavorites
                    ? 'Sudut favoritmu.'
                    : 'Cari sudut kota.'}
              </h1>
              {!splitDesktop && (
                <p>
                  {onlyFavorites
                    ? 'Lokasi pilihanmu, selalu dekat.'
                    : 'Jalan yang kamu lewati. Kota yang kamu kenal.'}
                </p>
              )}
            </div>
            <CameraSearch query={query} onChange={setQuery} className="desktop-search-wrap" />
            <div className="desktop-category-filter">
              <CategorySelect value={category} onChange={setCategory} options={CATEGORIES} />
            </div>
            <div className="health-public-filter-desktop">
              {healthSelect}
              {sourceNotice && (
                <p className="health-source-notice" role="status">
                  {sourceNotice}
                </p>
              )}
            </div>
            <div className="list-summary">
              <span>
                {filtered.length} lokasi{onlyFavorites ? ' favorit' : ''}
              </span>
              {query || category !== 'Semua' || healthFilter !== 'Semua' ? (
                <button type="button" className="reset-filters" onClick={resetFilters}>
                  Reset filter
                  <X size={12} />
                </button>
              ) : (
                <span>
                  <MapPin size={12} />
                  {filtered.filter(camera => camera.position).length} di peta
                </span>
              )}
            </div>
            <div className="camera-list" id="camera-list" ref={cameraList} tabIndex={-1}>
              {(desktop || view === 'list') &&
                (!splitDesktop || selected) &&
                filtered.map(camera => (
                  <CameraRow
                    compact={splitDesktop}
                    camera={camera}
                    selected={selectedId === camera.id}
                    favorite={favorites.includes(camera.id)}
                    health={health[camera.id]}
                    onSelect={select}
                    onToggleFavorite={toggleFavorite}
                    key={camera.id}
                  />
                ))}
              {!filtered.length && empty}
            </div>
            <div className="sidebar-foot">
              <span className="floating-location-mark">
                <MapPin size={17} />
              </span>
              <span>
                Jombang, Jawa Timur
                <small>
                  {mapped} titik peta · {cameras.length} kamera publik
                </small>
              </span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </div>
          </aside>

          <section
            className="explorer-content"
            aria-label={view === 'map' ? 'Peta kamera Jombang' : 'Galeri kamera Jombang'}
          >
            <div className="map-view" aria-hidden={view !== 'map'} inert={view !== 'map'}>
              <div
                className="map-entry-content"
                inert={mapLoading}
                aria-hidden={mapLoading || undefined}
              >
                {hasViewedMap ? (
                  <MapView
                    cameras={filtered}
                    health={health}
                    selected={selected}
                    onSelect={select}
                    active={view === 'map'}
                    sidebarOpen={sidebarOpen}
                    onReady={onMapReady}
                    onViewportChange={onMapViewport}
                    onRadarToggle={openRadar}
                    modernMobile
                  />
                ) : (
                  view === 'map' && <MapInitialView position={selected?.position} />
                )}
              </div>
            </div>

            {view === 'list' && (
              <div className="gallery-view" ref={gallery} tabIndex={splitDesktop ? -1 : undefined}>
                <div className="gallery-heading">
                  <div>
                    <p className="eyebrow">
                      {onlyFavorites ? 'TERSIMPAN UNTUKMU' : 'JELAJAHI RUANG PUBLIK'}
                    </p>
                    <h2>
                      {onlyFavorites ? 'Sudut kota pilihanmu.' : 'Jombang dalam pandangan.'}
                    </h2>
                    <p>
                      Pilih kamera untuk menonton. Sampul berlabel arsip atau foto area, bukan live.
                    </p>
                  </div>
                  <span className="gallery-result-count">
                    {filtered.length}
                    <small>kamera</small>
                  </span>
                </div>
                <div className="camera-grid">
                  {filtered.map(camera => (
                    <CameraGalleryCard
                      compact={splitDesktop}
                      camera={camera}
                      selected={selectedId === camera.id}
                      favorite={favorites.includes(camera.id)}
                      health={health[camera.id]}
                      onSelect={select}
                      onToggleFavorite={toggleFavorite}
                      key={camera.id}
                    />
                  ))}
                </div>
                {!filtered.length && empty}
              </div>
            )}

            {!selected && view === 'map' && !filtered.length && (
              <div className="map-empty-state">{empty}</div>
            )}

            {selected && !desktop && view === 'list' && presentation === 'compact' && !playerFullscreen && (
              <div
                className="p2-sheet-backdrop"
                aria-hidden="true"
                onClick={closePanel}
              />
            )}

            {selected && (
              <CameraDetailPanel
                cameraId={selected.id}
                label={`Detail kamera ${selected.name}`}
                weatherOpen={weatherCameraId === selected.id}
                presentation={presentation}
                onPresentationChange={setPresentation}
                onDismiss={closePanel}
                entrance={entrance}
                fullscreen={playerFullscreen}
                heading={
                  <div className="detail-heading">
                    <div>
                      {!splitDesktop && (
                        <p className="eyebrow">
                          <span className="preview-eyebrow-mark" />
                          {selected.category}
                          <span className="detail-camera-number">
                            CAM {String(selected.monitorId).padStart(2, '0')}
                          </span>
                        </p>
                      )}
                      <h2 ref={focusDetailHeading} tabIndex={-1}>
                        {selected.name}
                      </h2>
                      {splitDesktop && <HealthBadge health={health[selected.id]} time />}
                    </div>
                    <ExplorerTip label="Tutup kamera">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Tutup detail kamera"
                        onClick={closePanel}
                      >
                        <X size={18} />
                      </Button>
                    </ExplorerTip>
                  </div>
                }
              >
                <CameraPlayer
                  key={selected.id}
                  mobile={!desktop}
                  modernMobile
                  desktopList={splitDesktop}
                  camera={selected}
                  onHealthChange={reportHealth}
                  presentation={presentation}
                  onPresentationChange={setPresentation}
                  favorite={favorites.includes(selected.id)}
                  onToggleFavorite={() => toggleFavorite(selected.id)}
                  onFullscreenChange={setPlayerFullscreen}
                  captureGuard={captureGuard}
                />
                {splitDesktop ? (
                  <details className="desktop-list-camera-health">
                    <summary>
                      Detail pemeriksaan
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    {healthDetail}
                  </details>
                ) : (
                  healthDetail
                )}
                <CameraWeather
                  key={`weather-${selected.id}`}
                  camera={selected}
                  open={weatherCameraId === selected.id}
                  onOpenChange={open => setWeatherCameraId(open ? selected.id : null)}
                />
              </CameraDetailPanel>
            )}
          </section>
        </main>

        <Collapsible.Root open={dataOpen} onOpenChange={setDataOpen} className="explorer-footer">
          <Collapsible.Content className="footer-data-content">
            <DataNotes total={cameras.length} mapped={mapped} />
          </Collapsible.Content>
          <Collapsible.Trigger asChild>
            <button
              type="button"
              className="footer-bar floating-source-trigger"
              aria-label="Informasi sumber data"
            >
              <span>
                <span className="floating-source-dot" />
                SUMBER PUBLIK · DISKOMINFO JOMBANG
              </span>
              <span className="footer-info" aria-hidden="true">
                <Info size={14} />
                <ChevronDown size={12} />
              </span>
            </button>
          </Collapsible.Trigger>
        </Collapsible.Root>

        <div className={`explorer-notice ${notice ? 'is-visible' : ''}`} role="status" aria-live="polite">
          {notice && (
            <>
              <Check size={15} />
              {notice}
            </>
          )}
        </div>

        <RadarSummaryDialog
          open={radarOpen}
          onOpenChange={setRadarOpen}
          desktop={desktop}
          returnFocus={radarTrigger}
        />

        <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
          <DialogContent
            className="data-dialog explorer-mobile-dialog p2-data-dialog"
            overlayClassName="p2-dialog-overlay"
            closeLabel="Tutup informasi kamera dan peta"
          >
            <div className="explorer-dialog-header">
              <span className="dialog-sheet-mark" aria-hidden="true" />
              <DialogTitle>Tentang kamera dan peta</DialogTitle>
              <DialogDescription>
                Pantau Jombang adalah penampil independen untuk CCTV publik Jombang.
              </DialogDescription>
            </div>
            <div className="explorer-dialog-body">
              <DataNotes total={cameras.length} mapped={mapped} />
            </div>
            <div className="explorer-dialog-footer">
              <DialogClose asChild>
                <Button className="dialog-done">
                  Mengerti
                  <Check size={17} />
                </Button>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ExplorerTooltip.Provider>
  );
}
