import type {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {AdminAuthForm} from '@/components/admin/auth-form';
import {databaseReady} from '@/lib/supabase/server';
import '../../admin/admin.css';

export const metadata: Metadata = {title: 'Aktivasi akses · Pantau Jombang', robots: {index: false, follow: false}, referrer: 'no-referrer'};

export default async function ConfirmPage({searchParams}: {
  searchParams: Promise<{token_hash?: string; type?: string}>;
}) {
  const {token_hash: token, type} = await searchParams;
  if (!token || !/^[a-f0-9]{40,128}$/i.test(token) || !['invite', 'recovery'].includes(type ?? '')) redirect('/admin/login?link=expired');
  // A preview GET never consumes the token. Verification requires the form's POST.
  return <div className="admin-root"><AdminAuthForm mode="activate" configured={databaseReady()}
    activation={{token, type: type as 'invite' | 'recovery'}}/></div>;
}
