import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {createClient} from '@supabase/supabase-js';
import {cookies} from 'next/headers';
import {supabaseConfig} from './config';

export function databaseReady() {
  const config = supabaseConfig(); const ref = process.env.SUPABASE_PROJECT_REF;
  return Boolean(config && ref && config.url === `https://${ref}.supabase.co` && process.env.SUPABASE_SECRET_KEY);
}

export async function serverSupabase() {
  const config = supabaseConfig();
  if (!config) throw new Error('Layanan admin belum dikonfigurasi.');
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try { for (const {name, value, options} of values) jar.set(name, value, options); }
        catch { /* Server Components use the session refreshed by proxy.ts. */ }
      },
    },
  });
}

export function serviceSupabase() {
  const config = supabaseConfig();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!config || !secret || !databaseReady()) throw new Error('Layanan data belum dikonfigurasi atau project ref tidak cocok.');
  return createClient(config.url, secret, {
    auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false},
    global: {fetch: (input, init) => fetch(input, {...init, cache: 'no-store'})},
  });
}
