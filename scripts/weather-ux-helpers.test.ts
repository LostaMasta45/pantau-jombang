import assert from 'node:assert/strict';
import {cameras} from '../lib/catalog';
import {villageByCode} from '../lib/weather/regions';
import {
  DISTRICT_CENTERS,
  describeJombangPoint,
  findRepresentativeVillageCode,
  formatDistanceKm,
  resolveBmkgVillageForPoint,
} from '../lib/weather/location-label';
import {
  bmkgDescriptionToWeatherCode,
  describeSatelliteRainShort,
  evaluateAlertImpact,
  extractAlertSummary,
  groupHourlyByDay,
  summarizeWeatherForHumans,
} from '../lib/weather/plain-language';
import type {ForecastSlot,SatelliteRain,WeatherAlert} from '../lib/weather/types';

// 1. Friendly area labeling & BMKG adm4 resolution for all 21 districts
const centerInfo=describeJombangPoint({lat:-7.5461,lng:112.2331},cameras);
assert.equal(centerInfo.district?.name,'Jombang');
assert.equal(centerInfo.areaLabel,'Sekitar Kec. Jombang');
assert.equal(centerInfo.gpsLabel,'Lokasiku · Kec. Jombang');
assert.ok(centerInfo.nearestCamera,'Center Jombang should resolve a nearest CCTV');

const diwekInfo=describeJombangPoint({lat:-7.5966,lng:112.2389},cameras);
assert.equal(diwekInfo.district?.name,'Diwek');
assert.equal(diwekInfo.gpsLabel,'Lokasiku · Kec. Diwek');

for(const district of DISTRICT_CENTERS){
  const code=findRepresentativeVillageCode(district.code);
  assert.ok(villageByCode.has(code),`District ${district.name} (${district.code}) must resolve a valid BMKG adm4 village code, got ${code}`);
  assert.equal(villageByCode.get(code)?.district,district.code);
}
assert.ok(villageByCode.has(resolveBmkgVillageForPoint({lat:-7.5293,lng:112.3398})));

assert.equal(formatDistanceKm(0.32),'300 m');
assert.equal(formatDistanceKm(1.46),'1,5 km');

// 2. BMKG weather description mapping
assert.equal(bmkgDescriptionToWeatherCode('Cerah'),0);
assert.equal(bmkgDescriptionToWeatherCode('Cerah Berawan'),1);
assert.equal(bmkgDescriptionToWeatherCode('Berawan'),3);
assert.equal(bmkgDescriptionToWeatherCode('Hujan Ringan'),61);
assert.equal(bmkgDescriptionToWeatherCode('Hujan Sedang'),63);
assert.equal(bmkgDescriptionToWeatherCode('Hujan Lebat'),65);
assert.equal(bmkgDescriptionToWeatherCode('Hujan Petir'),95);

// 3. Alert impact detection (inside vs nearby vs clear)
const sampleAlert:WeatherAlert={
  id:'alert-1',
  sentAt:'2026-12-07T06:00:00.000Z',
  startsAt:'2026-12-07T06:00:00.000Z',
  expiresAt:'2026-12-07T10:00:00.000Z',
  headline:'Peringatan Dini Cuaca Jawa Timur',
  description:'Berpotensi terjadi hujan sedang hingga lebat disertai petir dan angin kencang di wilayah Kabupaten Jombang: Jombang, Diwek, Peterongan, Mojoagung, dan dapat meluas ke wilayah Sumobito, Jogoroto, Mojowarno.',
  instruction:'Waspada pohon tumbang dan genangan air.',
  severity:'Severe',
  certainty:'Likely',
  sourceUrl:'https://www.bmkg.go.id/alerts/nowcast/id/sample_alert.xml',
  polygons:[[
    {lat:-7.53,lng:112.21},
    {lat:-7.53,lng:112.26},
    {lat:-7.57,lng:112.26},
    {lat:-7.57,lng:112.21},
  ]],
  cameraIds:[],
};

assert.equal(evaluateAlertImpact({lat:-7.5461,lng:112.2331},[]).status,'clear');
assert.equal(evaluateAlertImpact({lat:-7.5461,lng:112.2331},[sampleAlert]).status,'inside');
assert.equal(evaluateAlertImpact({lat:-7.7166,lng:112.3886},[sampleAlert]).status,'nearby');

// 4. Human weather summary — Himawari-9 MUST be primary live truth
const baseSlot:ForecastSlot={
  time:'2026-12-07T04:00:00.000Z', // 11.00 WIB
  description:'Hujan Ringan',
  temperature:27,
  humidity:75,
  windSpeed:12,
  windDirection:'T',
  weatherCode:61,
};
const drySatellite:SatelliteRain={
  level:'none',
  nearbyLevel:'none',
  label:'Tidak terpantau awan hujan aktif',
  detail:'Belum terdeteksi potensi hujan pada titik ini.',
  observedAt:'2026-12-07T04:30:00.000Z',
  source:'BMKG Himawari-9',
  sourceUrl:'https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_RP_Jatim.png',
};

// At 11.30 WIB, even if the 11.00 WIB prediction slot says "Hujan Ringan", dry Himawari-9 MUST stay calm!
const dryNowSummary=summarizeWeatherForHumans({
  current:baseSlot,
  satelliteRain:drySatellite,
  upcomingSlots:[baseSlot],
  alertImpact:evaluateAlertImpact({lat:-7.5461,lng:112.2331},[]),
  now:Date.parse('2026-12-07T04:30:00.000Z'),
});
assert.equal(dryNowSummary.tone,'calm');
assert.equal(dryNowSummary.badgeText,'Satelit: Tidak Hujan');
assert.equal(dryNowSummary.isSatelliteLive,true);

// Dry Himawari-9 + strictly future BMKG rainy slot (14.00 WIB) stays calm & labels forecast as prediction
const dryWithFutureRain=summarizeWeatherForHumans({
  current:baseSlot,
  satelliteRain:drySatellite,
  upcomingSlots:[
    baseSlot,
    {...baseSlot,time:'2026-12-07T07:00:00.000Z',description:'Hujan Ringan'},
  ],
  alertImpact:evaluateAlertImpact({lat:-7.5461,lng:112.2331},[]),
  now:Date.parse('2026-12-07T04:30:00.000Z'),
});
assert.equal(dryWithFutureRain.tone,'calm');
assert.ok(dryWithFutureRain.advice.toLowerCase().includes('hanya prediksi'));

// Active Himawari-9 heavy rain triggers live rain tone immediately
const heavySummary=summarizeWeatherForHumans({
  current:{...baseSlot,description:'Berawan',weatherCode:3},
  satelliteRain:{
    ...drySatellite,
    level:'heavy',
    nearbyLevel:'heavy',
    label:'Hujan lebat / deras',
    detail:'Terdeteksi langsung',
  },
  upcomingSlots:[baseSlot],
  alertImpact:evaluateAlertImpact({lat:-7.5461,lng:112.2331},[]),
  now:Date.parse('2026-12-07T04:30:00.000Z'),
});
assert.equal(heavySummary.tone,'rain');
assert.equal(heavySummary.badgeText,'Satelit: Hujan Deras');
assert.equal(describeSatelliteRainShort(drySatellite).value,'Tidak Hujan');

// 5. Grouping 3-hourly BMKG slots by Jakarta day
const nowMs=Date.parse('2026-12-07T03:00:00.000Z'); // 10:00 WIB
const slots:ForecastSlot[]=[
  {...baseSlot,time:'2026-12-07T04:00:00.000Z',description:'Cerah Berawan',temperature:31},
  {...baseSlot,time:'2026-12-07T07:00:00.000Z',description:'Hujan Ringan',temperature:28},
  {...baseSlot,time:'2026-12-08T04:00:00.000Z',description:'Berawan',temperature:30},
  {...baseSlot,time:'2026-12-09T04:00:00.000Z',description:'Cerah',temperature:29},
];
const groups=groupHourlyByDay(slots,nowMs);
assert.equal(groups.length,3);
assert.equal(groups[0].label,'Hari Ini');
assert.equal(groups[0].minTemp,28);
assert.equal(groups[0].maxTemp,31);
assert.equal(groups[0].hasRainForecast,true);
assert.equal(groups[1].label,'Besok');
assert.equal(groups[1].hasRainForecast,false);
assert.equal(groups[2].label,'Lusa');

// 6. Alert description split
const extracted=extractAlertSummary(sampleAlert.description);
assert.ok(extracted.summary.includes('hujan sedang hingga lebat'));
assert.ok(extracted.areaDetails?.includes('Kabupaten Jombang'));

console.log('weather-ux-helpers.test.ts: ALL PASSED');
