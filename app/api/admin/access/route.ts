import {requireAdmin} from '@/lib/admin/auth';
import {errorResponse, HttpError, isUuid, jsonBody, noStore, rateLimit, sameOrigin} from '@/lib/analytics/server';
import {serviceSupabase} from '@/lib/supabase/server';

export async function GET() {
  try {
    await requireAdmin(true); const db = serviceSupabase();
    const [accounts, audit] = await Promise.all([
      db.from('cctv_admins').select('user_id,email,role,active,is_owner,created_at').order('created_at'),
      db.from('cctv_audit_log').select('id,actor_id,target_email,action,created_at').order('created_at', {ascending: false}).limit(30),
    ]);
    if (accounts.error || audit.error) throw new HttpError(503, 'Data akses belum tersedia.');
    return Response.json({accounts: accounts.data, audit: audit.data}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request); const actor = await requireAdmin(true);
    await rateLimit(request, 'admin-access', 15);
    const body = await jsonBody(request);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || !['admin','superadmin'].includes(String(body.role))) throw new HttpError(400, 'Email atau peran tidak valid.');
    const db = serviceSupabase();
    const {data: existing, error: lookupError} = await db.from('cctv_admins').select('user_id').eq('email', email).maybeSingle();
    if (lookupError) throw new HttpError(503, 'Akses belum tersedia.');
    if (existing) throw new HttpError(409, 'Akun sudah terdaftar. Gunakan pengaturan akun yang ada.');
    // Generate a link; no email is sent. The superadmin shares it explicitly.
    const {data, error} = await db.auth.admin.generateLink({type: 'invite', email});
    if (error || !data.user || !data.properties?.hashed_token) throw new HttpError(409, 'Tautan aktivasi belum dapat dibuat. Pastikan akun belum terdaftar.');
    const {error: accessError} = await db.rpc('cctv_update_access', {
      p_actor: actor.user_id, p_target: data.user.id, p_email: email, p_active: true, p_role: body.role,
    });
    if (accessError) throw new HttpError(503, 'Akses belum berhasil disimpan.');
    const url = new URL('/auth/confirm', new URL(request.url).origin);
    url.searchParams.set('token_hash', data.properties.hashed_token); url.searchParams.set('type', 'invite');
    return Response.json({ok: true, activationUrl: url.toString()}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}

export async function PATCH(request: Request) {
  try {
    sameOrigin(request); const actor = await requireAdmin(true);
    const body = await jsonBody(request);
    if (!isUuid(body.userId) || typeof body.active !== 'boolean' || !['admin','superadmin'].includes(String(body.role))) throw new HttpError(400, 'Pengaturan tidak valid.');
    const db = serviceSupabase();
    const {data: target, error} = await db.from('cctv_admins').select('email,is_owner').eq('user_id', body.userId).maybeSingle();
    if (error) throw new HttpError(503, 'Data akses belum tersedia.');
    if (!target) throw new HttpError(404, 'Akun tidak ditemukan.');
    if (body.userId === actor.user_id || target.is_owner) throw new HttpError(400, 'Akun pemilik dan akun sendiri tidak dapat diubah.');
    const {error: updateError} = await db.rpc('cctv_update_access', {
      p_actor: actor.user_id, p_target: body.userId, p_email: target.email, p_active: body.active, p_role: body.role,
    });
    if (updateError) throw new HttpError(503, 'Perubahan akses belum berhasil.');
    return Response.json({ok: true}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
