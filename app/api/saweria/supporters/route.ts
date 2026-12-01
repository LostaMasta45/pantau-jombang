import {NextResponse} from 'next/server';
import {getPublicSaweriaSummary} from '@/lib/saweria/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const summary = await getPublicSaweriaSummary();
  return NextResponse.json(summary, {
    status: 200,
    headers: {
      'Cache-Control': 'public, max-age=20, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
