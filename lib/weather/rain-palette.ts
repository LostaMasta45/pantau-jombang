// BMKG Himawari-9 Rainfall Potential active rain cores (primary) + LibreWXR Viper HD (forecast/fallback).
// Keep rendered map tiles and the legend aligned.
export const RAIN_COLOR_SCHEME = 10;
export const RAIN_TILE_STYLE = 'bmkg-himawari-v4';
export const RAIN_MAX_NATIVE_ZOOM = 12;
export const RAIN_PALETTE_GRADIENT = 'linear-gradient(90deg, #24da79 0%, #1abb5a 28%, #facc15 55%, #f97316 74%, #ef2a2a 90%, #c026d3 100%)';
export const RAIN_LEGEND = [
  {label: 'Ringan–sedang', range: 'BMKG Moderate', color: '#1abb5a', description: 'Hijau · inti hujan ringan hingga sedang yang aktif'},
  {label: 'Sedang–lebat', range: 'Moderate–Heavy', color: '#facc15', description: 'Kuning · penguatan hujan menuju intensitas lebat'},
  {label: 'Lebat', range: 'BMKG Heavy', color: '#f97316', description: 'Jingga · inti hujan lebat pada satelit BMKG'},
  {label: 'Sangat lebat', range: 'BMKG Very Heavy', color: '#ef2a2a', description: 'Merah hingga ungu · inti hujan sangat lebat / badai'},
] as const;
