# Deployment produksi dan verifikasi pengunjung — 3 November 2026

## Tujuan dan versi

- Domain produksi: https://pantaujombang.web.id
- Login: https://pantaujombang.web.id/admin/login
- Aktivitas: https://pantaujombang.web.id/admin?tab=realtime
- Repo: `LostaMasta45/pantau-jombang`, branch `main`.
- Commit implementasi: `406e8c60065ec8d7b3083385c9bd84251db8d6cf`.
- Commit perbaikan build: `6b83e78650c96c00a63ff046caf7f5f39f63a198`.
- Deployment aplikasi yang diverifikasi: `dpl_6USYGW7hGLo7o26fefb6zvAACe9K`, status READY, dipastikan sebagai production deployment oleh dashboard API.
- URL versi: https://pantaujombang-av7ekgc55-losta-mastas-projects.vercel.app

Proyek yang benar adalah `pantaujombang`, ID `prj_FmiHurHSKOirVyeniVnfrKaiPc2L`, team `team_xQryKcBJKI8CnPSVR3xDMrab` / `losta-mastas-projects`. Koneksi MCP Vercel saat pekerjaan ini mengakses akun Rayo Kurir dengan proyek lama `pantau-jombang`, yang bukan pemegang domain tersebut. Konfigurasi produksi diselesaikan melalui dashboard Vercel pada sesi Chrome Reza yang sudah terautentikasi. Tautan proyek lokal yang diabaikan Git diperbaiki ke ID produksi yang benar. Identitas/author Git tidak diganti untuk melewati hak akses.

## Konfigurasi

Tujuh variabel dipasang hanya untuk Production. `SUPABASE_SECRET_KEY`, `ANALYTICS_SIGNING_SECRET` dan `SUPABASE_PROJECT_REF` disimpan sebagai Secret; empat variabel `NEXT_PUBLIC_*` sebagai Config. Site URL adalah domain produksi, project ref cocok dengan `qkxiradqbkboxsvlpgsj`, dan pencatatan produksi diaktifkan. Signing secret produksi berbeda dari lokal. Nilai secret tidak dimasukkan ke Git atau dokumentasi.

MCP Supabase mengonfirmasi URL proyek dan migrasi `20261103041028_cctv_admin_analytics` sudah terpasang. Tidak ada migrasi ulang atau perubahan tabel saat deployment ini. Pendaftaran publik tetap ditutup, dan akun pemilik terverifikasi aktif/superadmin dengan email dan password tersedia.

## Build dan verifikasi

Build otomatis pertama dari `406e8c6` gagal dengan TS7006 pada parameter status callback subscribe di dashboard. Parameter diberi tipe `REALTIME_SUBSCRIBE_STATES` dari SDK. Karena ada error build nyata, `npx tsc --noEmit` dijalankan dan selesai tanpa diagnostik. Push `6b83e78` kemudian menghasilkan deployment READY. Tidak ada lint, full suite atau benchmark tambahan.

Pemeriksaan produksi yang berhasil:

1. `/api/analytics/config` HTTP 200 dengan `enabled=true`.
2. `/api/stats/public` HTTP 200 dengan `collection.enabled=true` / `reason=active`.
3. Halaman login HTTP 200; sesi pemilik pada produksi berhasil mengakses `/api/admin/summary` (200) dan dashboard. Sesi verifikasi dibuat melalui tautan privat sekali pakai tanpa mengirim email atau mengubah password.
4. Satu jendela Chrome Profile 1 benar-benar membuka beranda produksi. Sebelum kunjungan, database/agregat nol. Setelahnya, API dan query MCP menunjukkan online 1, hari ini 1, kunjungan 1 dan satu sesi. Tidak ada INSERT event buatan melalui SQL.
5. Reload pada browser/cookie yang sama menambah event pembukaan halaman menjadi 2, tetapi pengunjung hari ini dan kunjungan tetap 1.
6. Dashboard terhubung ke channel privat. Observasi frame WebSocket, termasuk frame biner, menangkap pesan `changed` setelah aktivitas nyata. Permintaan ringkasan berikutnya selesai 2.710 ms setelah pesan dalam sampel ini, dan baris aktivitas browser muncul tanpa refresh manual. Instrumentasi hanya menyimpan timestamp dan angka agregat, bukan token atau isi sesi.

Jendela pengunjung khusus verifikasi ditutup setelah pengecekan. Kunjungan tersebut adalah aktivitas browser nyata untuk verifikasi dan tetap menjadi bagian statistik; tidak dihapus atau disamarkan sebagai trafik organik.

## Arti realtime

Dashboard mengambil data ulang berdasarkan sinyal realtime dengan jarak minimal 5 detik antarpermintaan; polling 30 detik menjadi fallback. Satu sampel 2,7 detik bukan jaminan latency untuk setiap jaringan/kunjungan. Online berarti ada aktivitas dalam 90 detik terakhir. Kedaluwarsa online setelah tab ditutup terlihat pada pembacaan berikutnya, sehingga tidak dijanjikan langsung hilang saat tab ditutup.

Statistik publik memakai cache CDN 30 detik/stale-while-revalidate 30 detik dan polling UI 30 detik. Karena itu angka publik dapat tertinggal dari dashboard. Lokasi tetap hanya dibagikan dengan persetujuan dan bukan syarat ikut hitungan umum.
