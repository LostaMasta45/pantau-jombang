'use client';
import {createBrowserClient} from '@supabase/ssr';
import {supabaseConfig} from './config';

let client: ReturnType<typeof createBrowserClient> | undefined;
export function browserSupabase() {
  const config = supabaseConfig();
  if (!config) throw new Error('Layanan admin belum dikonfigurasi.');
  return client ??= createBrowserClient(config.url, config.key);
}
