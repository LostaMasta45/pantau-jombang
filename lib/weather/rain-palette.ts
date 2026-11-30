// BMKG Himawari-9 Rainfall Potential (primary) + LibreWXR Viper HD (forecast/fallback).
// Keep rendered map tiles and the legend aligned.
export const RAIN_COLOR_SCHEME = 10;
export const RAIN_TILE_STYLE = 'bmkg-himawari-v3';
export const RAIN_MAX_NATIVE_ZOOM = 12;
export const RAIN_PALETTE_GRADIENT = 'linear-gradient(90deg, #24da79 0%, #1abb5a 25%, #facc15 50%, #f97316 75%, #ef2a2a 90%, #c026d3 100%)';
export const RAIN_LEGEND = [
  {label: 'Ringan', range: 'Hujan ringan', color: '#1abb5a', description: 'Hijau · potensi hujan ringan (BMKG Slight)'},
  {label: 'Sedang', range: 'Hujan sedang', color: '#facc15', description: 'Kuning · potensi hujan sedang (BMKG Moderate)'},
  {label: 'Lebat', range: 'Hujan lebat', color: '#f97316', description: 'Jingga · potensi hujan lebat (BMKG Heavy)'},
  {label: 'Sangat lebat', range: 'Sangat lebat', color: '#ef2a2a', description: 'Merah hingga ungu · potensi hujan sangat lebat (BMKG Very Heavy)'},
] as const;
