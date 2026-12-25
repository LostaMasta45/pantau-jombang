import type {Position} from '@/lib/catalog';
import {pointInRing} from './regions';
import type {ForecastSlot, SatelliteRain, WeatherAlert} from './types';

export type PlainRainLevel = {
  id: 'light' | 'rising' | 'heavy' | 'storm';
  shortLabel: string;
  label: string;
  color: string;
  tint: string;
  position: string;
  summary: string;
  tip: string;
};

/**
 * Layman-friendly 4-step rain palette aligned 1:1 with BMKG Himawari-9 tiles in bmkg-rain.ts.
 */
export const RAIN_PLAIN_LEVELS: readonly PlainRainLevel[] = [
  {
    id: 'light',
    shortLabel: 'Ringan',
    label: 'Gerimis – Hujan Ringan',
    color: '#16a34a',
    tint: '#16a34a22',
    position: '14%',
    summary: 'Warna hijau menandakan gerimis hingga hujan ringan yang mulai turun merata.',
    tip: 'Siapkan payung atau jas hujan tipis bila hendak keluar rumah.',
  },
  {
    id: 'rising',
    shortLabel: 'Mulai Deras',
    label: 'Hujan Sedang – Menguat',
    color: '#eab308',
    tint: '#facc152b',
    position: '48%',
    summary: 'Warna kuning menandakan hujan sedang yang mulai menguat di sekitar area tersebut.',
    tip: 'Jalanan mulai licin. Pakai jas hujan sebelum berkendara motor.',
  },
  {
    id: 'heavy',
    shortLabel: 'Deras',
    label: 'Hujan Lebat / Deras',
    color: '#f97316',
    tint: '#f9731626',
    position: '72%',
    summary: 'Warna oranye menandakan hujan deras dengan jarak pandang berkurang dan potensi genangan.',
    tip: 'Kurangi kecepatan kendaraan, nyalakan lampu, dan pantau CCTV sebelum berangkat.',
  },
  {
    id: 'storm',
    shortLabel: 'Badai',
    label: 'Sangat Lebat / Badai',
    color: '#dc2626',
    tint: '#ef444428',
    position: '92%',
    summary: 'Warna merah menandakan hujan sangat lebat berpotensi disertai petir dan angin kencang.',
    tip: 'Sebaiknya tunda perjalanan motor dan hindari berteduh di bawah pohon atau baliho.',
  },
] as const;

export type AlertImpactStatus = 'inside' | 'nearby' | 'clear';

export type AlertImpact = {
  status: AlertImpactStatus;
  insideAlerts: WeatherAlert[];
  nearbyAlerts: WeatherAlert[];
  primaryAlert: WeatherAlert | null;
};

export function evaluateAlertImpact(point: Position, activeAlerts: WeatherAlert[]): AlertImpact {
  if (!activeAlerts.length) {
    return {status: 'clear', insideAlerts: [], nearbyAlerts: [], primaryAlert: null};
  }
  const insideAlerts: WeatherAlert[] = [];
  const nearbyAlerts: WeatherAlert[] = [];
  for (const alert of activeAlerts) {
    const hitsPoint = alert.polygons.some(ring => pointInRing(point, ring));
    if (hitsPoint) insideAlerts.push(alert);
    else nearbyAlerts.push(alert);
  }
  if (insideAlerts.length) {
    return {
      status: 'inside',
      insideAlerts,
      nearbyAlerts,
      primaryAlert: insideAlerts[0],
    };
  }
  return {
    status: 'nearby',
    insideAlerts: [],
    nearbyAlerts,
    primaryAlert: nearbyAlerts[0],
  };
}

/**
 * Maps official BMKG weather_desc strings into WMO-like codes used by WeatherSymbol icons.
 */
export function bmkgDescriptionToWeatherCode(description: string | null | undefined): number {
  const text = (description || '').trim().toLocaleLowerCase('id');
  if (!text) return 3;
  if (text.includes('petir') || text.includes('badai')) return 95;
  if (text.includes('sangat lebat') || text.includes('lebat') || text.includes('deras')) return 65;
  if (text.includes('hujan sedang')) return 63;
  if (text.includes('hujan ringan') || text.includes('hujan lokal')) return 61;
  if (text.includes('gerimis') || text.includes('hujan')) return 51;
  if (text.includes('kabut') || text.includes('kabur') || text.includes('asap')) return 45;
  if (text.includes('cerah berawan')) return 1;
  if (text === 'cerah') return 0;
  if (text.includes('berawan')) return 3;
  return 2;
}

export function isRainyWeatherDescription(description: string | null | undefined): boolean {
  const text = (description || '').trim().toLocaleLowerCase('id');
  return text.includes('hujan') || text.includes('gerimis') || text.includes('petir') || text.includes('badai');
}

export function describeWindDirectionPlain(dir: string | null | undefined): string {
  const code = (dir || '').trim().toUpperCase();
  const map: Record<string, string> = {
    N: 'Utara',
    U: 'Utara',
    NE: 'Timur Laut',
    TL: 'Timur Laut',
    E: 'Timur',
    T: 'Timur',
    SE: 'Tenggara',
    TG: 'Tenggara',
    S: 'Selatan',
    SW: 'Barat Daya',
    BD: 'Barat Daya',
    W: 'Barat',
    B: 'Barat',
    NW: 'Barat Laut',
    BL: 'Barat Laut',
    VARIABLE: 'Berubah-ubah',
  };
  return map[code] || '';
}

export type WeatherTone = 'calm' | 'watch' | 'rain' | 'storm';

export type HumanWeatherSummary = {
  tone: WeatherTone;
  badgeText: string;
  headline: string;
  advice: string;
  rainColor: string;
  /** Whether the live rain status is backed by actual BMKG Himawari-9 satellite reading */
  isSatelliteLive: boolean;
};

function formatHourWib(iso: string): string {
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(iso)) + '.00 WIB'
  );
}

/**
 * Produces a layman-friendly, HONEST weather summary:
 * 1. BMKG Himawari-9 satellite observation is the PRIMARY ground truth for rain right now.
 * 2. Official BMKG Prakiraan Cuaca & Peringatan Dini are clearly framed as PREDICTIONS / POTENSI
 *    so users are never misled by a dry sky showing a false "Peluang Hujan" alarm.
 */
export function summarizeWeatherForHumans(params: {
  current: ForecastSlot | null | undefined;
  satelliteRain: SatelliteRain | null | undefined;
  upcomingSlots: ForecastSlot[];
  alertImpact: AlertImpact;
  now?: number;
}): HumanWeatherSummary {
  const {current, satelliteRain, upcomingSlots, alertImpact, now = Date.now()} = params;
  const hasSatellite = !!satelliteRain;
  const isDopplerRadar = satelliteRain?.source === 'Radar Cuaca Live';
  const liveTag = isDopplerRadar ? 'Radar' : 'Satelit';
  const liveSourceText = isDopplerRadar ? 'radar cuaca aktual' : 'satelit BMKG Himawari-9';
  const satLevel = satelliteRain
    ? satelliteRain.level !== 'none'
      ? satelliteRain.level
      : satelliteRain.nearbyLevel
    : 'none';
  const satDirect = !!satelliteRain && satelliteRain.level !== 'none';

  // 1. Live Radar / Satellite shows active rain right now (highest accuracy / ground truth)
  if (satLevel === 'very-heavy') {
    return {
      tone: 'storm',
      badgeText: satDirect ? `${liveTag}: Hujan Sangat Lebat` : `${liveTag}: Badai di Sekitar`,
      headline: satDirect
        ? `Terpantau inti hujan sangat lebat / badai tepat di lokasimu dari ${liveSourceText}.`
        : `Terpantau inti hujan sangat lebat di dekat lokasimu (±3,5 km) dari ${liveSourceText}.`,
      advice: 'Sebaiknya tunda perjalanan motor, hindari pohon besar, dan pantau peta hujan + CCTV.',
      rainColor: '#dc2626',
      isSatelliteLive: true,
    };
  }

  if (satLevel === 'heavy') {
    return {
      tone: 'rain',
      badgeText: satDirect ? `${liveTag}: Hujan Deras` : `${liveTag}: Deras di Sekitar`,
      headline: satDirect
        ? `Terpantau hujan deras tepat di lokasimu dari ${liveSourceText}.`
        : `Inti hujan deras terpantau dekat lokasimu (±3,5 km) dari ${liveSourceText}.`,
      advice: 'Siapkan jas hujan, hati-hati jalan licin, dan cek CCTV sekitar sebelum berangkat.',
      rainColor: '#f97316',
      isSatelliteLive: true,
    };
  }

  if (satLevel === 'moderate') {
    return {
      tone: 'watch',
      badgeText: satDirect ? `${liveTag}: Hujan Sedang` : `${liveTag}: Hujan di Sekitar`,
      headline: satDirect
        ? `Terpantau hujan sedang mulai menguat di lokasimu dari ${liveSourceText}.`
        : `Inti hujan sedang terpantau dalam radius ±3,5 km dari lokasimu.`,
      advice: 'Jalan mulai basah/licin. Siapkan jas hujan bila hendak berkendara.',
      rainColor: '#eab308',
      isSatelliteLive: true,
    };
  }

  if (satLevel === 'light') {
    return {
      tone: 'watch',
      badgeText: satDirect ? `${liveTag}: Gerimis – Ringan` : `${liveTag}: Gerimis di Sekitar`,
      headline: satDirect
        ? `Terpantau gerimis hingga hujan ringan di sekitarmu dari ${liveSourceText}.`
        : `Ada awan hujan ringan dalam radius ±3,5 km dari lokasimu.`,
      advice: 'Bawa payung atau jas hujan tipis untuk jaga-jaga saat beraktivitas di luar.',
      rainColor: '#16a34a',
      isSatelliteLive: true,
    };
  }

  // 2. If live radar/satellite is temporarily unavailable, never falsely claim "Aman · Tidak Hujan"
  // when the active forecast slot itself reports rain or measurable precipitation.
  if (!hasSatellite && current && (isRainyWeatherDescription(current.description) || (current.precipitation ?? 0) >= 0.3)) {
    const descLower = current.description.toLocaleLowerCase('id');
    const isHeavy = descLower.includes('petir') || descLower.includes('badai') || descLower.includes('lebat') || descLower.includes('deras');
    return {
      tone: isHeavy ? 'rain' : 'watch',
      badgeText: `Prakiraan: ${current.description}`,
      headline: `${current.description} terindikasi pada data prakiraan jam ini (radar langsung sedang dimuat ulang).`,
      advice: 'Tetap waspada jalan licin dan periksa warna peta hujan serta CCTV terdekat untuk kondisi langsung.',
      rainColor: isHeavy ? '#f97316' : '#eab308',
      isSatelliteLive: false,
    };
  }

  // 3. Live radar/satellite shows NO active rain right now.
  // Be honest if BMKG has a regional early warning (which is still a prediction/potensi).
  if (alertImpact.status === 'inside') {
    return {
      tone: 'storm',
      badgeText: `${liveTag} Kering · Peringatan BMKG`,
      headline:
        `Pantauan ${liveSourceText} belum melihat hujan di titikmu sekarang, namun ada peringatan dini potensi cuaca ekstrem BMKG.`,
      advice:
        'Peringatan dini bersifat prediksi dan bisa berbeda dari kondisi nyata, tetap pantau warna peta hujan & CCTV.',
      rainColor: '#dc2626',
      isSatelliteLive: hasSatellite,
    };
  }

  // Look only at strictly future forecast slots (next 6 hours) so past slots like 11.00 at 11.30 never confuse users.
  const futureRainSlot = upcomingSlots.find(slot => {
    const ms = Date.parse(slot.time);
    if (!Number.isFinite(ms) || ms <= now || ms > now + 6 * 3600000) return false;
    return isRainyWeatherDescription(slot.description);
  });

  if (alertImpact.status === 'nearby') {
    return {
      tone: 'calm',
      badgeText: 'Tidak Hujan · Info BMKG',
      headline: hasSatellite
        ? `Pantauan ${liveSourceText} tidak menunjukkan inti hujan di lokasimu saat ini.`
        : 'Belum terpantau hujan aktif di lokasimu saat ini.',
      advice:
        'Ada peringatan dini BMKG (prediksi) di wilayah Jombang lain — cek peta hujan bila hendak bepergian.',
      rainColor: '#145f4c',
      isSatelliteLive: hasSatellite,
    };
  }

  if (futureRainSlot) {
    return {
      tone: 'calm',
      badgeText: hasSatellite ? `${liveTag}: Tidak Hujan` : 'Aman · Belum Hujan',
      headline: hasSatellite
        ? `Pantauan ${liveSourceText} tidak mendeteksi inti hujan di lokasimu saat ini.`
        : `${current?.description || 'Berawan'} — belum terpantau hujan aktif sekarang.`,
      advice: `Prakiraan BMKG (hanya prediksi, bisa meleset) mencatat potensi ${futureRainSlot.description} sekitar ${formatHourWib(futureRainSlot.time)}.`,
      rainColor: '#145f4c',
      isSatelliteLive: hasSatellite,
    };
  }

  return {
    tone: 'calm',
    badgeText: hasSatellite ? `${liveTag}: Tidak Hujan` : 'Aman · Tidak Hujan',
    headline: hasSatellite
      ? `Pantauan ${liveSourceText} tidak mendeteksi inti hujan aktif di sekitarmu saat ini.`
      : `${current?.description || 'Cerah berawan'} dan belum tampak awan hujan aktif di sekitarmu.`,
    advice: 'Kondisi cukup kondusif untuk beraktivitas. Cek warna peta hujan & CCTV untuk kondisi nyata.',
    rainColor: '#145f4c',
    isSatelliteLive: hasSatellite,
  };
}

export function describeSatelliteRainShort(sat: SatelliteRain | null | undefined, loading = false): {
  value: string;
  note: string;
  color: string;
} {
  if (!sat) {
    return {
      value: loading ? 'Memuat…' : 'Belum terbaca',
      note: 'Radar Cuaca Live',
      color: 'var(--muted-foreground)',
    };
  }
  const sourceNote = sat.source === 'Radar Cuaca Live' ? 'Aktual · Radar Live' : 'Aktual · Himawari-9';
  const active = sat.level !== 'none' ? sat.level : sat.nearbyLevel;
  const nearbySuffix = sat.level === 'none' && sat.nearbyLevel !== 'none' ? ' (±3 km)' : '';
  switch (active) {
    case 'very-heavy':
      return {value: `Badai${nearbySuffix}`, note: sourceNote, color: '#dc2626'};
    case 'heavy':
      return {value: `Deras${nearbySuffix}`, note: sourceNote, color: '#f97316'};
    case 'moderate':
      return {value: `Sedang${nearbySuffix}`, note: sourceNote, color: '#eab308'};
    case 'light':
      return {value: `Ringan${nearbySuffix}`, note: sourceNote, color: '#16a34a'};
    default:
      return {value: 'Tidak Hujan', note: sourceNote, color: 'var(--primary)'};
  }
}

export function describeWindPlain(speed: number | null | undefined): string {
  if (speed === null || speed === undefined) return 'Belum tersedia';
  if (speed < 8) return 'Tenang';
  if (speed < 20) return 'Sepoi-sepoi';
  if (speed < 35) return 'Cukup kencang';
  return 'Kencang · waspada';
}

export function describeHumidityPlain(humidity: number | null | undefined): string {
  if (humidity === null || humidity === undefined) return 'Belum tersedia';
  if (humidity < 55) return 'Kering';
  if (humidity <= 78) return 'Nyaman';
  return 'Cukup lembap';
}

export function describeRainChancePlain(chance: number | null | undefined): string {
  if (chance === null || chance === undefined) return 'Belum tersedia';
  if (chance < 20) return 'Kecil';
  if (chance < 50) return 'Sedang';
  if (chance < 75) return 'Tinggi';
  return 'Sangat tinggi';
}

export type DayHourlyGroup = {
  key: string;
  label: string;
  sublabel: string;
  slots: ForecastSlot[];
  minTemp: number | null;
  maxTemp: number | null;
  maxRainChance: number | null;
  hasRainForecast: boolean;
};

function jakartaDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find(p => p.type === 'year')?.value ?? '0000';
  const month = parts.find(p => p.type === 'month')?.value ?? '00';
  const day = parts.find(p => p.type === 'day')?.value ?? '00';
  return `${year}-${month}-${day}`;
}

export function groupHourlyByDay(slots: ForecastSlot[], now = Date.now()): DayHourlyGroup[] {
  const todayKey = jakartaDayKey(new Date(now));
  const tomorrowKey = jakartaDayKey(new Date(now + 86_400_000));
  const afterTomorrowKey = jakartaDayKey(new Date(now + 2 * 86_400_000));

  const map = new Map<string, ForecastSlot[]>();
  for (const slot of slots) {
    const ms = Date.parse(slot.time);
    if (!Number.isFinite(ms)) continue;
    const key = jakartaDayKey(new Date(ms));
    const bucket = map.get(key);
    if (bucket) bucket.push(slot);
    else map.set(key, [slot]);
  }

  return [...map.entries()].slice(0, 3).map(([key, items]) => {
    const sampleDate = new Date(items[0].time);
    const weekday = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
    }).format(sampleDate);
    const shortDate = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'short',
    }).format(sampleDate);

    const label =
      key === todayKey ? 'Hari Ini' : key === tomorrowKey ? 'Besok' : key === afterTomorrowKey ? 'Lusa' : weekday;

    const temps = items.map(s => s.temperature).filter((t): t is number => t !== null && t !== undefined);
    const chances = items.map(s => s.rainChance).filter((c): c is number => c !== null && c !== undefined);
    const hasRainForecast = items.some(
      s => isRainyWeatherDescription(s.description) || (s.rainChance ?? 0) >= 55,
    );

    return {
      key,
      label,
      sublabel: shortDate,
      slots: items,
      minTemp: temps.length ? Math.round(Math.min(...temps)) : null,
      maxTemp: temps.length ? Math.round(Math.max(...temps)) : null,
      maxRainChance: chances.length ? Math.round(Math.max(...chances)) : null,
      hasRainForecast,
    };
  });
}

export function extractAlertSummary(description: string): {summary: string; areaDetails: string | null} {
  const cleaned = description.trim();
  if (!cleaned) return {summary: '', areaDetails: null};
  const splitMatch = cleaned.match(/(?:di wilayah|meliputi|antara lain|dan dapat meluas ke)\s*:?/i);
  if (!splitMatch || splitMatch.index === undefined || splitMatch.index < 30 || cleaned.length < 180) {
    return {summary: cleaned, areaDetails: null};
  }
  const summary = cleaned.slice(0, splitMatch.index).trim().replace(/[,;:\s]+$/, '.');
  const areaDetails = cleaned.slice(splitMatch.index).trim();
  return {summary, areaDetails};
}
