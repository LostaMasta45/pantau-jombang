import {requireAdmin} from '@/lib/admin/auth';
import {serverSupabase, serviceSupabase, databaseReady} from '@/lib/supabase/server';
import {errorResponse, HttpError, jsonBody, noStore, rateLimit, requestOrigin, sameOrigin} from '@/lib/analytics/server';

export async function POST(request: Request, {params}: {params: Promise<{action: string}>}) {
  try {
    sameOrigin(request);
    if (!databaseReady()) throw new HttpError(503, 'Layanan admin belum dikonfigurasi.');
    const {action} = await params; const client = await serverSupabase();
    if (action === 'logout') {
      await client.auth.signOut(); return Response.json({ok: true}, {headers: noStore});
    }
    if (!['login','reset','password','activate'].includes(action)) throw new HttpError(404, 'Aksi tidak tersedia.');
    await rateLimit(request, `auth-${action}`, 10);
    const body = await jsonBody(request);
    if (action === 'activate') {
      if (typeof body.token_hash !== 'string' || !/^[a-f0-9]{40,128}$/i.test(body.token_hash)
        || typeof body.type !== 'string' || !['invite', 'recovery'].includes(body.type)) throw new HttpError(400, 'Tautan tidak valid. Minta tautan aktivasi baru.');
      const {error} = await client.auth.verifyOtp({token_hash: body.token_hash, type: body.type as 'invite' | 'recovery'});
      if (error) {
        if (error.code === 'otp_expired' || error.status === 403) throw new HttpError(410, 'Tautan sudah dipakai atau kedaluwarsa. Minta tautan baru untuk melanjutkan.');
        throw new HttpError(503, 'Tautan belum dapat diverifikasi. Periksa koneksi lalu coba lagi.');
      }
      try { await requireAdmin(); }
      catch (error) { await client.auth.signOut(); throw error; }
      return Response.json({ok: true}, {headers: noStore});
    }
    if (action === 'password') {
      await requireAdmin();
      if (typeof body.password !== 'string' || body.password.length<12 || body.password.length>128) throw new HttpError(400, 'Gunakan password 12–128 karakter.');
      const {error} = await client.auth.updateUser({password: body.password});
      if (error) throw new HttpError(400, 'Password belum berhasil diubah. Gunakan password baru yang lebih kuat.');
      return Response.json({ok: true}, {headers: noStore});
    }
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254) throw new HttpError(400, 'Masukkan email yang valid.');
    if (action === 'reset') {
      const {data, error: accessError} = await serviceSupabase().from('cctv_admins').select('active').eq('email', email).maybeSingle();
      if (accessError) throw new HttpError(503, 'Layanan pemulihan belum tersedia.');
      if (data?.active) {
        const {error} = await client.auth.resetPasswordForEmail(email, {redirectTo: `${requestOrigin(request)}/auth/callback`});
        if (error) {
          // Keep the public response uniform and log diagnostics without account or token data.
          console.warn('[pantau-admin] Recovery email not sent', {code: error.code, status: error.status});
        }
      }
      return Response.json({ok: true, message: 'Periksa kotak masuk dan folder spam. Buka tautan di browser yang sama. Jika email tidak tiba, hubungi superadmin.'}, {headers: noStore});
    }
    if (typeof body.password !== 'string' || body.password.length>128) throw new HttpError(400, 'Masukkan password.');
    const {error} = await client.auth.signInWithPassword({email, password: body.password});
    if (error) throw new HttpError(401, 'Email atau password tidak sesuai.');
    try { await requireAdmin(); }
    catch (error) { await client.auth.signOut(); throw error; }
    return Response.json({ok: true}, {headers: noStore});
  } catch (error) { return errorResponse(error); }
}
