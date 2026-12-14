# Monitoring kamera lokal

Upgrade ini tidak mengubah model 3D, data Supabase, konfigurasi VPS, atau Cloudflare. Worker terpisah dari Next.js dan tidak dimulai otomatis oleh website. Gunakan Node.js 22.

```bash
npm install
npm run dev
# Terminal terpisah:
npm run health:worker
# Atau satu putaran saja:
npm run health:once
```

Website: http://127.0.0.1:3012. Worker dan aplikasi harus memakai direktori kerja yang sama. Lokasi default penyimpanan adalah `.local/camera-health/` (diabaikan Git). `CAMERA_HEALTH_DIR` dapat menunjuk lokasi lain, tetapi nilainya harus sama pada kedua proses. Data hanya berisi metadata, hash, ringkasan sampel, dan histori; gambar/video tidak disimpan. `tsx` dikunci ke 4.23.15, analisis menggunakan `sharp` yang sudah tersedia.

## Cara membaca status

Ketersediaan (belum diketahui, tersambung, diperiksa ulang, tidak tersambung) berbeda dari kesegaran (belum terverifikasi, perubahan visual, diduga macet, terlambat). Jumlah kedua kelompok dapat tumpang tindih. JPEG valid membuktikan gambar diterima, bukan waktu pengambilannya. Sumber saat ini tidak menyediakan timestamp frame tepercaya yang dibaca aplikasi, sehingga `frameAt` tetap null; header HTTP Date bukan timestamp frame dan tidak digunakan sebagai pengganti.

Pemeriksaan berjalan sekali per monitor unik, termasuk untuk lokasi yang berbagi video. Interval normal setiap 5 menit, maksimal 2 kamera bersamaan, batas probe 6 detik setelah sesi sumber siap. Kegagalan memerlukan tiga sampel berturut-turut dengan jeda minimal 30 detik. Kamera offline diperiksa setiap 10 menit. Tombol superadmin menerima paling banyak 4 kamera dan cooldown 1 menit per kamera; tombol ini tidak melewati jeda konfirmasi offline. Permintaan dibatasi katalog dan antrean maksimal satu entri per kamera.

Dugaan macet memerlukan minimal tiga sampel valid selama 10 menit: area tengah 60% dinormalisasi ke grayscale 32?24, dHash 64 bit memiliki jarak maksimal 2, dan rata-rata selisih piksel maksimal 0,25/255 terhadap sampel acuan. Selisih kecil hingga 1,2/255 memutus rangkaian dugaan macet dan tetap berstatus belum terverifikasi bila jarak hash maksimal 2. Area gelap (rata-rata <18/255) dan hampir seragam (deviasi <8) tidak menghasilkan dugaan baru. Adegan yang statis tetap dapat menyerupai gambar macet; label selalu dugaan. Sampel gagal tidak menambah bukti visual. Restart mempertahankan histori dan waktu perubahan terakhir, tetapi membangun ulang bukti kesegaran.

Gangguan koneksi, autentikasi, atau TLS bersama menghentikan probe sementara selama 60 detik dan tidak langsung menaikkan penghitung kegagalan semua kamera. Kebijakan TLS, sesi publik, validasi JPEG, dan hash gambar error digunakan kembali dari adapter sumber yang sudah ada. Tidak ada pelonggaran TLS global.

Heartbeat setiap 10 detik. Lewat 30 detik berarti worker terhenti; hasil kamera lewat 15 menit ditandai lama. Status lama tidak ditampilkan sebagai sehat terverifikasi. Satu putaran `health:once` keluar setelah selesai; karena worker tidak lagi aktif, website kemudian menandai hasil sebagai lama/tertunda. Untuk status yang terus diperbarui, gunakan `health:worker`.

## Penyimpanan dan API

`snapshot.json` dan `history.json` diganti secara atomik. `requests.json` menyimpan antrean dan waktu cooldown; lock PID mencegah dua worker memakai folder yang sama dan mencegah penulisan antrean bersamaan. Lock proses yang sudah mati dipulihkan saat startup; PID hidup tidak diambil alih. Histori dibatasi tujuh hari dan dipangkas di bawah 23 MB agar file temporer, snapshot, serta metadata tetap memiliki ruang dalam anggaran 50 MB. Agregasi 24 jam/7 hari dihitung oleh worker, bukan browser/API pada setiap polling. Rasio adalah hasil sampel, bukan persentase uptime kontinu.

- `GET /api/camera-health`: seluruh katalog atau `?ids=122,123`; hanya membaca snapshot, cache publik 15 detik.
- `POST /api/camera-health`: kompatibilitas pembaca lama, body `{"ids":[122]}`, maksimal 4 ID; tidak melakukan probe.
- `GET /api/admin/camera-health`: status dan agregasi, admin/superadmin, no-store.
- `GET /api/admin/camera-health?id=122`: tambahan histori tujuh hari untuk kamera pilihan; histori dimuat hanya saat diminta.
- `POST /api/admin/camera-health/recheck`: antrekan ulang, khusus superadmin, no-store.
- `GET /api/admin/system-health`: heartbeat, antrean, respons sumber, memori, CPU, ruang monitoring, dan perubahan sumber terbaru; khusus superadmin, no-store.

Autentikasi dan pemeriksaan peran menggunakan `requireAdmin` yang sudah ada. Tidak ada migrasi atau perubahan akun/data produksi. Panel admin lokal memerlukan login pada origin lokal. Tab Monitoring CCTV tidak bergantung pada keberhasilan statistik pengunjung. Panel Kesehatan Sistem berlabel lingkungan lokal dan tidak mewakili VPS.

Browser membaca status setiap 30 detik saat terlihat. Permintaan dibatalkan ketika disembunyikan/unmount, dengan backoff kegagalan. Pemutar tetap boleh dibuka terlepas dari status monitoring, dan hasil pemutar tidak menimpa snapshot bersama. Alternatif memakai koordinat katalog; tanpa koordinat, dipilih dari kategori yang sama. Tidak ada permintaan GPS otomatis.

## Loader dan performa

Intro peta dan cuaca berbagi jam antar fallback route/halaman, selesai sekitar dua detik, dan menampilkan 1?100%. Hanya komponen loader yang mengikuti angka progress. Data yang belum siap memakai indikator dan tombol coba lagi masing-masing. Pengaturan reduced motion, navigasi, favorit, dan fokus keyboard dipertahankan.

Font Plus Jakarta Sans yang sama tersedia sebagai WOFF2 (60.452 byte, sebelumnya TTF 176.288 byte). Peta, pemutar, radar, dan monitoring admin tetap dipisahkan dari route yang tidak menggunakannya. Thumbnail memakai ukuran responsif dan lazy loading yang sudah tersedia. Status marker diperbarui pada objek Leaflet yang sama; filter menambah/menghapus marker tanpa membangun ulang peta. Preview tile awal ditemukan dari HTML pada peta mobile. Tidak ada perubahan mekanisme model 3D.

Lihat laporan pengukuran lokal di `performance-2026-11-30.md`. Hasil lokal bukan skor PageSpeed produksi. Tidak ada push atau deploy dalam tahap ini.

## Produksi VPS

Worker juga memeriksa satu stream publik v2 setiap sekitar 60 detik, bergiliran antara 134, 122 dan 151. Pemeriksaan berbagi batas dua koneksi pemeriksaan dengan antrean foto. Worker berhenti sesudah dua JPEG berhasil didekode atau setelah 18 detik. Lihat `liveCheck` pada `/api/camera-health` untuk waktu mulai, ID, waktu frame pertama, jumlah frame dan apakah byte kedua JPEG berbeda. Perbedaan byte tidak membuktikan kapan adegan direkam. Hasil diperbarui lewat heartbeat, tanpa menyimpan video. Pemeriksaan ini terpisah dari status foto per kamera.

Deployment production menjalankan container Docker terpisah `pantau-jombang-health-worker` (`--init --restart unless-stopped`) di samping container web `pantau-jombang`. Keduanya memakai image `pantau-jombang:latest` yang sama dan membagi volume host `/opt/apps/pantau-jombang-data/camera-health` ke `/app/.local/camera-health` (`CAMERA_HEALTH_DIR=/app/.local/camera-health`), sehingga API produksi membaca snapshot/histori secara langsung dari worker dan data tetap bertahan lintas rebuild/reboot.
