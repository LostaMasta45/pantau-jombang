import 'server-only';
import {unstable_cache} from 'next/cache';
import {serviceSupabase} from '@/lib/supabase/server';

const wibOffset = 7 * 60 * 60 * 1000;
const dayMs = 24 * 60 * 60 * 1000;
const hourMs = 60 * 60 * 1000;

const readCameraHours = unstable_cache(async (_project: string, day: string, days: number) => {
  const db = serviceSupabase();
  const start = Date.parse(`${day}T00:00:00+07:00`) - (days - 1) * dayMs;
  const now = Date.now();
  const signal = AbortSignal.timeout(9500);

  return Promise.all(Array.from({length: 24}, async (_, hour) => {
    const ranges = [];
    for (let dayIndex = 0; dayIndex < days; dayIndex++) {
      const from = start + dayIndex * dayMs + hour * hourMs;
      if (from >= now) break;
      const to = Math.min(from + hourMs, now);
      ranges.push(`and(created_at.gte.${new Date(from).toISOString()},created_at.lt.${new Date(to).toISOString()})`);
    }

    const {count, error} = await db.from('cctv_events')
      .select('id', {count: 'exact', head: true})
      .eq('kind', 'camera_open')
      .or(ranges.join(','))
      .abortSignal(signal);

    if (error || count === null) throw new Error(`Camera activity count failed (${error?.code || 'unavailable'}).`);
    return count;
  }));
}, ['cctv-camera-hours'], {revalidate: 300});

export function cameraOpenHours(days: number) {
  const date = new Date(Date.now() + wibOffset).toISOString().slice(0, 10);
  return readCameraHours(process.env.SUPABASE_PROJECT_REF ?? '', date, days);
}
