import {unavailableForecast} from '@/lib/weather/server';
import {inJombang, villageByCode} from '@/lib/weather/regions';
import {getResilientBmkgPointForecast} from '@/lib/weather/bmkg-resilient';

export const runtime = 'nodejs';
export const maxDuration = 20;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const latParam = params.get('lat');
  const lngParam = params.get('lng');
  const adm4Param = (params.get('adm4') || '').trim();

  const hasCoords = Boolean(latParam?.trim() && lngParam?.trim());
  const rawPoint = hasCoords ? {lat: Number(latParam), lng: Number(lngParam)} : null;

  if (rawPoint && !inJombang(rawPoint)) {
    return Response.json(unavailableForecast('Titik berada di luar wilayah Kabupaten Jombang.'), {
      status: 400,
      headers: {'Cache-Control': 'no-store'},
    });
  }

  if (!rawPoint && !villageByCode.has(adm4Param)) {
    return Response.json(unavailableForecast('Pilih titik di peta atau desa di Kabupaten Jombang.'), {
      status: 400,
      headers: {'Cache-Control': 'no-store'},
    });
  }

  const result = await getResilientBmkgPointForecast({
    point: rawPoint,
    adm4: adm4Param,
  });

  return Response.json(result.data, {
    status: result.statusCode,
    headers: {
      'Cache-Control':
        result.statusCode === 200
          ? 'public, max-age=60, s-maxage=900, stale-while-revalidate=1800'
          : 'no-store',
      'X-Weather-Tier': result.cacheTier,
    },
  });
}
