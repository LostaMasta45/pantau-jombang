import {AdminAuthForm} from '@/components/admin/auth-form';
import {databaseReady} from '@/lib/supabase/server';
export default async function LoginPage({searchParams}: {searchParams: Promise<{link?: string}>}) {
  const query = await searchParams;
  return <AdminAuthForm mode="login" configured={databaseReady()} linkExpired={query.link === 'expired'}/>;
}
