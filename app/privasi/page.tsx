import type {Metadata} from 'next';
import Link from 'next/link';
import {BrandLogo} from '@/components/brand-logo';
import {RevokeLocationButton} from '@/components/visitor-analytics';
const title = 'Privasi & lokasi · Pantau Jombang';
const description = 'Pelajari statistik kunjungan, izin lokasi, dan cara mencabut persetujuan lokasi di Pantau Jombang.';

export const metadata: Metadata = {
  title,
  description,
  alternates: {canonical: '/privasi'},
  openGraph: {title, description, url: '/privasi', type: 'website', locale: 'id_ID'},
};

export default function PrivacyPage() {
  return <main className="privacy-page"><Link href="/" className="site-brand-link" aria-label="Pantau Jombang, kembali ke beranda"><BrandLogo/></Link><h1>Privasi & lokasi.</h1>
    <p>Pantau Jombang memakai statistik kunjungan untuk mengetahui penggunaan situs dan gangguan pemutaran CCTV. Kamu tidak perlu membuat akun untuk menjelajah.</p>
    <h2>Statistik kunjungan</h2><p>Cookie pihak pertama berisi ID browser acak berlaku 30 hari. Statistik mencatat halaman beranda atau penjelajah, kamera yang dibuka, hasil koneksi, serta waktu aktivitas. Teks pencarian, token tayangan, dan IP mentah tidak disimpan dalam tabel analitik. Hosting tetap dapat memiliki log teknisnya sendiri.</p>
    <p>Pengunjung online berarti browser yang aktif dalam 90 detik terakhir. Kunjungan baru dimulai setelah 30 menit tidak aktif. Pengunjung unik merupakan estimasi per browser, bukan identitas atau jumlah orang yang pasti. Statistik publik hanya menampilkan angka gabungan.</p>
    <h2 id="lokasi">Lokasi sepenuhnya opsional</h2><p>Situs tidak menampilkan popup lokasi atau meminta izin lokasi otomatis saat halaman dibuka. Semua fitur kamera dan peta tetap dapat digunakan tanpa membagikan lokasi.</p>
    <p>Lokasi hanya dikirim setelah izin browser diberikan. Koordinat dibulatkan pada perangkat ke area sekitar 1 km sebelum dikirim; akurasi perangkat bisa lebih rendah. Hanya superadmin yang dapat melihat area tersebut. Kami tidak merekam pergerakan dan tidak mengganti izin yang ditolak dengan pelacakan lokasi IP.</p>
    <p>Setelah menyetujui, lokasi dapat diambil sekali lagi pada sesi kunjungan baru selama izin browser masih aktif. Lokasi tidak ditampilkan setelah 24 jam dan dibersihkan oleh jadwal retensi. Kamu dapat mencabut persetujuan serta menghapus lokasi yang terkait browser ini melalui tombol di bawah. Jika penghapusan gagal karena koneksi, aplikasi akan mencoba lagi saat dibuka.</p>
    <RevokeLocationButton/>
    <h2>Penyimpanan dan akses</h2><p>Event rinci disimpan 30 hari; agregat harian dan riwayat administrasi 12 bulan. Total kunjungan kumulatif tetap disimpan. ID dan aktivitas per browser hanya dapat dibaca oleh admin yang memiliki akses. Lokasi dipisahkan dan dibatasi ke superadmin.</p>
    <p>Kamu juga dapat mematikan izin lokasi dari pengaturan browser. Gunakan tombol pencabutan di situs untuk meminta penghapusan data lokasi yang sudah terkirim sebelum menghapus cookie browser.</p>
  </main>;
}
