// LibreWXR's published Viper HD palette. Keep map tiles and the legend together.
// dBZ is a relative intensity guide here, not rain probability or mm/hour.
export const RAIN_COLOR_SCHEME = 10;
export const RAIN_TILE_STYLE = 'viper-smooth-v1';
export const RAIN_MAX_NATIVE_ZOOM = 12;
export const RAIN_PALETTE_GRADIENT = 'linear-gradient(90deg, #0c89c9 0%, #24dd79 10%, #1abb5a 20%, #119a3b 30%, #08781b 40%, #fff71c 50%, #ff9d00 60%, #f90000 70%, #c30000 80%, #ba09b9 90%, #f76ced 100%)';
export const RAIN_LEGEND = [
  {label: 'Sangat ringan', range: '<20 dBZ', color: '#0c89c9', description: 'Biru hingga hijau muda'},
  {label: 'Ringan', range: '20–35 dBZ', color: '#119a3b', description: 'Hijau'},
  {label: 'Sedang', range: '35–45 dBZ', color: '#ff9d00', description: 'Kuning hingga jingga'},
  {label: 'Lebat', range: '45–55 dBZ', color: '#f90000', description: 'Merah'},
  {label: 'Sangat lebat', range: '≥55 dBZ', color: '#ba09b9', description: 'Ungu hingga merah muda'},
] as const;
