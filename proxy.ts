import {createServerClient} from '@supabase/ssr';
import {NextRequest, NextResponse} from 'next/server';
import {supabaseConfig} from '@/lib/supabase/config';

export async function proxy(request: NextRequest) {
  const config = supabaseConfig();
  if (!config) return NextResponse.next();
  let response = NextResponse.next({request});
  const client = createServerClient(config.url, config.key, {cookies: {
    getAll: () => request.cookies.getAll(),
    setAll(values) {
      for (const {name, value} of values) request.cookies.set(name, value);
      response = NextResponse.next({request});
      for (const {name, value, options} of values) response.cookies.set(name, value, options);
    },
  }});
  try {await client.auth.getClaims();} catch { /* Route authorization handles unavailable Auth. */ }
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
export const config = {matcher: ['/admin/:path*', '/api/admin/:path*', '/auth/:path*']};
