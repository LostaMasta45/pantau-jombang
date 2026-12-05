import {requireAdmin} from '@/lib/admin/auth';
import {cameraOpenHours} from '@/lib/analytics/camera-hours';
import {errorResponse, HttpError, noStore} from '@/lib/analytics/server';

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const days = new URL(request.url).searchParams.get('days') === '30' ? 30 : 7;
    const hours = await cameraOpenHours(days).catch(error => {
      console.warn('[pantau-admin] Hourly camera activity unavailable', error instanceof Error ? error.message : 'UnknownError');
      throw new HttpError(503, 'Data jam pembukaan belum tersedia.');
    });
    return Response.json({hours}, {headers: noStore});
  } catch (error) {
    return errorResponse(error);
  }
}
