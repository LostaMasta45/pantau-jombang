// BMKG Himawari-9 Rainfall Potential active rain cores (primary) + LibreWXR Viper HD (forecast/fallback).
// Keep rendered map tiles and the legend aligned 1:1.
export const RAIN_COLOR_SCHEME = 10;
export const RAIN_TILE_STYLE = 'bmkg-himawari-v5';
export const RAIN_MAX_NATIVE_ZOOM = 12;
export const RAIN_PALETTE_GRADIENT =
  'linear-gradient(90deg, #22c55e 0%, #16a34a 28%, #facc15 50%, #f97316 70%, #ef4444 88%, #b91c1c 100%)';
export const RAIN_LEGEND = [
  {
    label: 'Ringan–sedang',
    range: 'BMKG Moderate',
    color: '#16a34a',
    description: 'Hijau · hujan ringan hingga sedang (gerimis sampai hujan merata)',
  },
  {
    label: 'Lebat / deras',
    range: 'BMKG Heavy',
    color: '#f97316',
    description: 'Oranye · hujan lebat hingga deras (tepi kuning menandakan penguatan hujan)',
  },
  {
    label: 'Sangat lebat',
    range: 'BMKG Very Heavy',
    color: '#dc2626',
    description: 'Merah · inti hujan sangat lebat / badai, waspada petir & angin kencang',
  },
] as const;
