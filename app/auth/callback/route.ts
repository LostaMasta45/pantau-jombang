import {NextRequest, NextResponse} from 'next/server';
import {serverSupabase} from '@/lib/supabase/server';
import {requestOrigin} from '@/lib/analytics/server';
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (code) {
    try {
      const client = await serverSupabase();
      const {error} = await client.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL('/admin/password', requestOrigin(request)), {headers: {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}});
      console.warn('[pantau-admin] Recovery link exchange failed', {name: error.name, code: error.code, status: error.status});
    } catch { /* Fall through to login. */ }
  }
  return NextResponse.redirect(new URL('/admin/login?link=expired', requestOrigin(request)), {headers: {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}});
}
