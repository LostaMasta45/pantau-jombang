import {analyticsEnabled, noStore} from '@/lib/analytics/server';
export function GET(request: Request) {
  return Response.json({enabled: analyticsEnabled(request)}, {headers: noStore});
}
