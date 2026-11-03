# Dashboard admin dan statistik pengunjung

## Status implementasi

Proyek khusus Pantau Jombang adalah `qkxiradqbkboxsvlpgsj`. Login OAuth MCP berhasil, migrasi `20261103041028_cctv_admin_analytics` sudah diterapkan melalui MCP, dan 11 tabel telah diverifikasi memakai RLS. Semua RPC CCTV dibatasi ke server; fungsi statistik dan job retensi aktif.

Akun Auth `reza.nur.h45@gmail.com` sudah dibuat. Peran superadmin/pemilik dan audit setup ditambahkan melalui MCP dan diverifikasi. Konfigurasi lokal tersimpan di `.env.local` yang diabaikan Git. Aktivasi password dilakukan melalui tautan privat sekali pakai; tidak ada password bawaan atau email otomatis. Pengumpulan analitik lokal tetap dinonaktifkan. Konfigurasi produksi sudah dipasang di proyek Vercel `pantaujombang` dan domain https://pantaujombang.web.id sudah menerima deployment. Pencatatan produksi aktif; localhost tetap nonaktif.

Pemeriksaan lanjutan 3 November 2026 mengonfirmasi migrasi remote serta peran pemilik aktif melalui MCP. Chrome DevTools MCP sempat terputus lalu tersambung kembali ke sesi yang sama. Pendaftaran publik sudah dinonaktifkan dan diverifikasi melalui endpoint Auth (`disable_signup=true`, email aktif, anonymous nonaktif). Site URL terkonfirmasi `https://pantaujombang.web.id`; redirect yang tersimpan adalah `https://pantaujombang.web.id/auth/callback` dan `http://127.0.0.1:3012/auth/callback`. Error aktivasi akibat perpindahan host `127.0.0.1` ke `localhost` sudah direproduksi dan diperbaiki. GET konfirmasi tidak lagi menghabiskan token; POST eksplisit memverifikasi dan menyimpan sesi pada host yang sama. Alur Chrome berhasil membuka form password. Pemeriksaan saat deployment mengonfirmasi email pemilik dan password sudah tersedia; agent tidak mengubah password. Tautan aktivasi lama di `.local/` dapat kedaluwarsa dan bukan URL login produksi. Lihat `docs/admin-login-design.md` untuk perbaikan dan bukti pemeriksaan terarah; deployment dan verifikasi produksi tersedia di `docs/deployment-2026-11-03.md`.

## Aktivasi melalui koneksi proyek yang benar

1. Sediakan proyek Supabase khusus Pantau Jombang, lalu hubungkan MCP ke proyek itu. Cocokkan hasil `get_project_url` dengan project ref yang akan dipakai aplikasi. Inspeksi tabel, ekstensi, dan riwayat migrasi terlebih dahulu.
2. Migrasi sumber `supabase/migrations/20261103041028_cctv_admin_analytics.sql` sudah diterapkan melalui MCP `apply_migration`. Nama file mengikuti versi yang dikembalikan riwayat migrasi remote. Jangan menerapkannya ulang atau memindahkannya ke proyek aplikasi lain. Migrasi mengaktifkan RLS, membatasi seluruh RPC ke `service_role`, menyiapkan Broadcast privat, serta menjadwalkan pembersihan melalui pg_cron.
3. Verifikasi riwayat migrasi, keberadaan tabel/kebijakan, batas akses anon/authenticated, hasil `cctv_public_stats`, job `cctv-retention`, dan advisors melalui MCP. Pastikan Realtime mengizinkan channel privat. Gunakan pembatasan private-only pada proyek khusus ini.
4. Isi variabel pada `.env.example` melalui konfigurasi lokal/deployment yang aman. `SUPABASE_PROJECT_REF` dan URL harus cocok. `SUPABASE_SECRET_KEY` dan `ANALYTICS_SIGNING_SECRET` hanya berada di server. Kunci signing minimal 32 karakter acak. Jangan memasukkan nilainya ke Git.
5. Nonaktifkan pendaftaran publik di Supabase Auth, tetapkan Site URL ke domain produksi, dan izinkan redirect `/auth/callback` pada domain yang sama. Konfigurasikan SMTP untuk pemulihan password produksi. Aktivasi akun baru memakai tautan privat yang dibuat superadmin dan tidak mengirim email otomatis.
6. Buat akun pemilik melalui operasi Auth yang didukung koneksi. Bila MCP tidak menyediakan pengelolaan pengguna Auth, helper `npm run admin:setup` menggunakan API Admin SDK yang sama dari lingkungan server yang sudah dikonfigurasi. Helper hanya untuk proyek yang URL/ref-nya cocok dan migrasi CCTV sudah tersedia; output tautan aktivasi bersifat rahasia. Email pemilik ditetapkan ke `reza.nur.h45@gmail.com`. Buka tautan untuk membuat password sendiri; tidak ada password bawaan.
7. Aktifkan `NEXT_PUBLIC_ANALYTICS_ENABLED=true` setelah fondasi siap. Pengumpulan hanya berjalan pada produksi; localhost, preview, dan halaman admin tidak dicatat. Penerbitan/deploy dilakukan setelah diminta pemilik.

MCP proyek tidak menyediakan pengelolaan pengguna Auth, pengaturan Auth, atau pembacaan secret API key. Pengambilan kunci dan konfigurasi Auth dilakukan melalui dashboard Supabase di profil Chrome Reza; pembuatan identitas Auth memakai Admin SDK, sedangkan akses aplikasi dan audit disimpan melalui MCP. Kunci server tidak ditulis ke dokumentasi atau Git.

Advisor keamanan hanya melaporkan INFO `rls_enabled_no_policy` untuk 10 tabel yang sengaja hanya dapat diakses server. RLS aktif dan hak `anon`/`authenticated` dicabut; tidak ditambahkan kebijakan akses publik untuk menghilangkan INFO tersebut. [Penjelasan advisor](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy).

## Perilaku aplikasi

- `/admin`: ringkasan, grafik harian 7/30 hari, aktivitas online dan monitoring CCTV. Tab `locations` dan `access` hanya untuk superadmin.
- `/admin/login`: email/password dan permintaan pemulihan. `/admin/password`: menetapkan password melalui sesi aktivasi/pemulihan. Tidak ada formulir pendaftaran publik.
- `/api/admin/*`: memvalidasi sesi terhadap Supabase Auth dan membaca status/peran akun pada setiap permintaan, bukan mempercayai metadata yang bisa diedit pengguna. Pemilik utama dan akun sendiri tidak dapat dinonaktifkan atau diturunkan perannya melalui dashboard.
- `/api/stats/public`: hanya angka agregat. Cache CDN 30 detik dengan stale-while-revalidate 30 detik. Pada gangguan, tampilkan data terakhir beserta waktu dan pesan bahwa statistik belum tersedia.
- `/api/analytics/events`: cookie ID browser acak bertanda tangan, heartbeat 30 detik saat tab terlihat, deduplikasi event UUID, dan transaksi per browser untuk mencegah duplikasi kunjungan. Satu browser dianggap online selama 90 detik. Sesi baru dimulai setelah tidak aktif 30 menit. Hari memakai Asia/Jakarta.
- Server menyimpan total kumulatif terpisah dari agregat yang memiliki retensi, sehingga total tidak turun setelah pembersihan agregat lama.
- Beberapa tab dihitung satu browser online. Web Locks menyelaraskan pengiriman saat cookie pertama dibuat; browser tanpa Web Locks menggunakan cookie bersama dan antrean per tab, sehingga pembukaan tab pertama secara benar-benar serentak masih dapat menghasilkan estimasi tambahan.
- Aktivitas kamera diambil dari transisi pemutar, bukan token/URL sumber. Gangguan merupakan hasil percobaan koneksi yang dapat dipengaruhi jaringan pengunjung. Pengamatan lebih dari 15 menit ditandai lama. Tidak ada klaim uptime atau pemindaian otomatis seluruh CCTV.
- Broadcast privat hanya mengirim sinyal perubahan tanpa baris data, ID pengunjung, atau koordinat. Dashboard mengambil data ulang melalui API dengan jeda minimal 5 detik dan polling pemulihan 30 detik. Data lokasi tidak pernah dibroadcast.
- Endpoint penulisan memvalidasi origin, ukuran payload, tipe event, kamera terdaftar dan batas laju. HMAC per jam dari alamat yang diteruskan hosting dipakai untuk pembatasan laju tanpa menyimpan IP mentah di tabel analitik. Log teknis hosting berada di luar tabel ini.

## Lokasi dan persetujuan

Dialog muncul setelah interaksi pertama pada halaman publik dan setelah sesi berhasil dicatat. Permintaan browser hanya dipanggil ketika pengguna memilih berbagi. Koordinat dibulatkan ke dua desimal pada perangkat, dibulatkan lagi di server, lalu disimpan dengan radius minimal 800 m atau akurasi perangkat jika lebih besar. Grid sekitar 1 km bukan jaminan anonimitas atau akurasi GPS.

Persetujuan mempunyai nomor versi di database. Menyimpan koordinat harus menyertakan versi yang masih berlaku. Pencabutan menaikkan versi dan menghapus lokasi dalam transaksi, sehingga permintaan koordinat lama tidak dapat mengembalikannya. Preferensi tersinkron antartab; penghapusan yang gagal ditandai untuk dicoba lagi saat aplikasi dibuka. Perubahan izin browser menjadi ditolak memicu penghapusan jika pengunjung sebelumnya berbagi.

Pada sesi baru, lokasi hanya diambil otomatis jika preferensi sebelumnya setuju dan Permissions API melaporkan izin masih `granted`; tidak memunculkan dialog browser otomatis ketika status izin kembali `prompt`. Browser yang tidak mendukung Permissions API tetap dapat berbagi melalui tombol. Izin tidak wajib dan tidak ada fallback lokasi IP.

Lokasi dibatasi ke 24 jam pada query dan dibersihkan setiap 15 menit. Event/sesi rinci disimpan 30 hari; agregat dan audit akses 12 bulan. `/privasi` menjelaskan cookie, definisi statistik, pengumpulan lokasi dan penghapusan. Kontrol juga tersedia pada bagian Tentang Data penjelajah.

## Verifikasi yang diperlukan saat koneksi tersedia

Verifikasi migrasi dan akses database melalui MCP. Skenario penerimaan: hitungan awal/refesh/tab, pergantian hari WIB, sesi setelah 30 menit, expiry online 90 detik, izin diterima/ditolak/timeout, pencabutan saat pengambilan lokasi masih berlangsung, role admin versus superadmin, akses akun nonaktif, dan fallback saat realtime terputus.

Tidak ada build, typecheck, suite tes, atau pemeriksaan browser rutin yang diwajibkan dokumen ini. Sesuai preferensi proyek, bila error ditemukan jalankan pemeriksaan terkecil yang relevan dan catat hasil sebenarnya.

## Referensi

- [Umami — MIT](https://github.com/umami-software/umami): referensi analitik sederhana.
- [Rybbit — AGPL-3.0](https://github.com/rybbit-io/rybbit): referensi peta pengunjung.
- [Plausible](https://github.com/plausible/analytics): referensi penyajian statistik ringkas.
- [Supabase Broadcast](https://supabase.com/docs/guides/realtime/subscribing-to-database-changes) dan [otorisasi channel](https://supabase.com/docs/guides/realtime/authorization).

Tidak ada kode ketiga repo analitik yang disalin atau dijadikan dependensi runtime.
