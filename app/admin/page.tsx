import {redirect} from 'next/navigation';
import {connection} from 'next/server';
import Link from 'next/link';
import {requireAdmin} from '@/lib/admin/auth';
import {databaseReady} from '@/lib/supabase/server';
import {HttpError} from '@/lib/analytics/server';
import {cameras} from '@/lib/catalog';
import {AdminDashboard, type AdminTab} from '@/components/admin/dashboard';

export default async function AdminPage({searchParams}: {searchParams: Promise<{tab?: string}>}) {
  await connection();
  if (!databaseReady()) return <main className="admin-auth-card"><span className="admin-eyebrow">PANTAU JOMBANG / ADMIN</span><h1>Fondasi siap.<br/>Hubungkan datanya.</h1><p>Dashboard memerlukan proyek Supabase khusus Pantau Jombang. Login dan statistik akan tersedia setelah koneksi, migrasi, serta akun pemilik dikonfigurasi.</p><Link href="/">← Kembali ke situs</Link></main>;
  let access;
  try { access = await requireAdmin(); }
  catch (error) {
    if (error instanceof HttpError && (error.status === 401 || error.status === 403)) redirect('/admin/login');
    return <main className="admin-auth-card"><h1>Dashboard belum tersedia.</h1><p>Koneksi atau konfigurasi database perlu diselesaikan. Data pengunjung tidak ditampilkan sampai layanan siap.</p><Link href="/admin/login">Buka halaman masuk</Link></main>;
  }
  const {tab: query} = await searchParams;
  let tab: AdminTab = ['overview','realtime','cameras','locations','access','system'].includes(query ?? '') ? query as AdminTab : 'overview';
  if (access.role !== 'superadmin' && ['locations','access','system'].includes(tab)) tab = 'overview';
  return <AdminDashboard access={access} tab={tab} cameras={cameras.map(({id, name, category}) => ({id, name, category}))}/>;
}
