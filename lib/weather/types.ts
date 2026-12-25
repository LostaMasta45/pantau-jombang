import type {Position} from '@/lib/catalog';

export type WeatherStatus='available'|'unavailable'|'stale'|'partial';
export type WeatherMeta={
  source:'BMKG'|'RainViewer'|'Open-Meteo'|'LibreWXR';sourceUrl:string;retrievedAt:string;sourceUpdatedAt:string|null;
  status:WeatherStatus;message?:string;
};
export type SatelliteRainLevel='none'|'light'|'moderate'|'heavy'|'very-heavy';
export type SatelliteRain={
  level:SatelliteRainLevel;nearbyLevel:SatelliteRainLevel;label:string;detail:string;
  observedAt:string;source:'BMKG Himawari-9'|'Radar Cuaca Live';sourceUrl:string;
};
export type ForecastSlot={time:string;description:string;temperature:number|null;humidity:number|null;windSpeed:number|null;windDirection:string|null;rainChance?:number|null;precipitation?:number|null;weatherCode?:number|null};
export type ForecastData={meta:WeatherMeta;location:{code:string;village:string;district:string;position:Position}|null;slots:ForecastSlot[];current?:ForecastSlot;satelliteRain?:SatelliteRain|null;intervalMinutes?:number;gridPosition?:Position;model?:string};
export type WeatherAlert={
  id:string;sentAt:string;startsAt:string;expiresAt:string;headline:string;description:string;
  instruction:string;severity:string;certainty:string;sourceUrl:string;
  polygons:Position[][];cameraIds:number[];
};
export type AlertData={meta:WeatherMeta;alerts:WeatherAlert[]};
export type RainFrame={id:string;time:string;kind:'past'|'forecast';tileUrl:string;source?:'bmkg-himawari'|'rainviewer'|'librewxr'};
export type RainMapCoverage={frameId:string;state:'loading'|'painted'|'empty'|'unreadable'};
export type RadarData={
  meta:WeatherMeta;enabled:boolean;interpretationEnabled:false;frames:RainFrame[];cameraIndicators:[];
  attribution?:string;maxNativeZoom?:number;
};
