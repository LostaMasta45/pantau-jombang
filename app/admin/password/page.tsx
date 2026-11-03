import {redirect} from 'next/navigation';
import {requireAdmin} from '@/lib/admin/auth';
import {AdminAuthForm} from '@/components/admin/auth-form';
export default async function PasswordPage() {
  try { await requireAdmin(); } catch { redirect('/admin/login?link=expired'); }
  return <AdminAuthForm mode="password" configured/>;
}
