// Live Doppler Weather Radar (RainViewer dBZ remapped to WOFI/BMKG ramp) + BMKG Himawari-9 fallback.
// Keep rendered map tiles and the legend aligned 1:1.
export const RAIN_COLOR_SCHEME = 10;
export const RAIN_TILE_STYLE = 'radar-jombang-v6';
export const RAIN_MAX_NATIVE_ZOOM = 12;
export const RAIN_PALETTE_GRADIENT =
  'linear-gradient(90deg, #22c55e 0%, #16a34a 28%, #facc15 50%, #f97316 70%, #ef4444 88%, #b91c1c 100%)';
export const RAIN_LEGEND = [
  {
    label: 'Ringan–sedang',
    range: '15–34 dBZ',
    color: '#16a34a',
    description: 'Hijau · gerimis hingga hujan ringan–sedang yang mulai turun merata',
  },
  {
    label: 'Lebat / deras',
    range: '35–42 dBZ',
    color: '#f97316',
    description: 'Kuning–oranye · hujan sedang menguat hingga lebat / deras',
  },
  {
    label: 'Sangat lebat',
    range: '43+ dBZ',
    color: '#dc2626',
    description: 'Merah · inti hujan sangat lebat / badai, waspada petir & angin kencang',
  },
] as const;
