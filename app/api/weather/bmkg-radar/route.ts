import {getResilientBmkgRainFrames} from '@/lib/weather/bmkg-resilient';
import {unavailableRain} from '@/lib/weather/providers';

export const runtime = 'nodejs';
export const maxDuration = 20;

export async function GET() {
  try {
    const result = await getResilientBmkgRainFrames();
    const ok = result.data.enabled && result.data.frames.length > 0;
    return Response.json(result.data, {
      status: ok ? 200 : 503,
      headers: {
        'Cache-Control': ok
          ? 'public, max-age=30, s-maxage=60, stale-while-revalidate=120'
          : 'no-store',
        'X-Rain-Tier': result.cacheTier,
      },
    });
  } catch {
    return Response.json(unavailableRain(), {
      status: 503,
      headers: {'Cache-Control': 'no-store'},
    });
  }
}
