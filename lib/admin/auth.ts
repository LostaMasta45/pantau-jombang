import 'server-only';
import {serverSupabase, serviceSupabase, databaseReady} from '@/lib/supabase/server';
import {HttpError} from '@/lib/analytics/server';

export type AdminAccess = {user_id: string; email: string; role: 'admin' | 'superadmin'; active: boolean};

export async function requireAdmin(superadmin = false): Promise<AdminAccess> {
  if (!databaseReady()) throw new HttpError(503, 'Layanan admin belum dikonfigurasi.');
  const client = await serverSupabase();
  const {data: {user}, error} = await client.auth.getUser();
  if (error || !user) throw new HttpError(401, 'Silakan masuk kembali.');
  // Read the authoritative role every time: revoked access does not wait for JWT expiry.
  const {data, error: accessError} = await serviceSupabase().from('cctv_admins')
    .select('user_id,email,role,active').eq('user_id', user.id).maybeSingle();
  if (accessError) throw new HttpError(503, 'Data akses admin belum tersedia.');
  if (!data?.active || (superadmin && data.role !== 'superadmin')) throw new HttpError(403, 'Akses tidak diizinkan.');
  return data as AdminAccess;
}
