import type {CollectionStatus} from './types';

export const formatCount = (value?: number) => value === undefined ? '—' : value.toLocaleString('id-ID');
export const formatStatsTime = (value?: string) => value ? new Date(value).toLocaleTimeString('id-ID', {timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit'}) + ' WIB' : 'Belum diperbarui';
export function collectionLabel(status?: CollectionStatus) {
  if (!status) return 'Menunggu status pencatatan';
  return status.enabled ? 'Pencatatan aktif' : 'Pencatatan nonaktif';
}
export function collectionDescription(status?: CollectionStatus) {
  if (!status) return 'Status pencatatan akan muncul setelah data berhasil diambil.';
  switch (status.reason) {
    case 'active': return 'Aktivitas halaman publik dicatat. Angka diperbarui berkala, bukan hitungan manusia secara pasti.';
    case 'local': return 'Kunjungan di situs lokal tidak masuk hitungan. Angka di sini adalah data yang sudah tersimpan.';
    case 'preview': return 'Kunjungan di versi pratinjau tidak dicatat. Data tersimpan tetap dapat dilihat.';
    default: return 'Pencatatan pengunjung belum aktif di versi situs ini. Angka yang tampil berasal dari data tersimpan.';
  }
}
