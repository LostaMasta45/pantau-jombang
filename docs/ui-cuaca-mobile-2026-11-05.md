# UX Cuaca mobile — 5 November 2026

## Scope dan keputusan

- Pengguna melaporkan titik peta sulit dipilih, panel tidak bisa ditarik ke bawah, dan CCTV terlalu dominan di menu Cuaca. Permintaan tambahan: menu terakhir bottom bar menjadi Cuaca. Klarifikasi pengguna menegaskan navigasi utama di bagian bawah layar.
- Baseline lokal: 57 marker CCTV langsung tampil. Drawer selalu terbuka; callback penutupan membatalkan aksi. Seluruh ringkasan dibungkus Drawer.Content, yang mengabaikan drag pointer pada area konten.
- Navigasi source sebelumnya memiliki enam tujuan termasuk Cuaca dan Tentang. Kini lima tujuan: Beranda, Kamera, Peta, Favorit, Cuaca. Informasi sumber cuaca tetap melalui tombol info halaman.

## Implementasi

- `components/weather/weather-workspace.tsx`: tap peta membuka tab prakiraan, menampilkan koordinat/nama lokasi, dan menyembunyikan CCTV. CCTV diaktifkan hanya lewat tab CCTV. Pencarian default mencari desa/kecamatan; pencarian kamera hanya pada mode CCTV. Pemilihan desa memakai alur provider yang sudah ada.
- `components/weather/wx-map.tsx`: marker CCTV dikendalikan `showCameras`; marker lokasi pilihan diperbesar dan panning mempertimbangkan ruang antara kontrol atas dan panel. Klik bebas dalam batas Jombang tetap memilih koordinat.
- `components/weather/weather-sheet.tsx`: drawer dapat ditutup melalui swipe/Escape/tombol, dibuka kembali lewat navigasi Cuaca; header berada di luar Drawer.Content agar bisa ditarik. Snap ringkas 124px. Konten ringkas inert; konten panjang tetap bergulir. Pada layar pendek, pembukaan detail memakai snap 90% agar isi dapat dibaca.
- `components/mobile-nav.tsx`/CSS: lima kolom dan indikator; pada halaman Cuaca tombol Cuaca membuka prakiraan tanpa navigasi ulang, tujuan lain tetap berupa tautan. Provider memakai mekanisme kontrol navigasi yang sudah ada.
- `app/cuaca/workspace.css`: pegangan/tombol tutup, ringkasan yang dapat ditarik, petunjuk tap peta, tab tersembunyi saat ringkas, serta posisi timeline menyesuaikan panel ringkas/tertutup. Transisi transform dan reduced motion mengikuti implementasi sebelumnya.

## Pemeriksaan aktual

- Next dev mengompilasi `/cuaca` dan merespons HTTP 200. Log hanya menunjukkan peringatan Reduced Motion dari Motion; tidak ditemukan overlay compile error pada pembacaan terarah.
- Chrome DevTools MCP, profil Chrome yang sudah terhubung; tidak memakai CUA/snapshot/screenshot.
- 390 × 844: marker CCTV default 0; bottom bar lima tujuan dengan Cuaca aktif sebagai tombol. Tombol tutup menutup panel; tombol Cuaca membukanya kembali dengan konten gulir aktif.
- Simulasi TouchEvent pada header menggeser panel dari `top=432.16` ke ringkas `top=616`; simulasi tarik berikutnya menutup panel sepenuhnya. Ini simulasi browser, bukan pengujian sentuh perangkat fisik.
- Memilih tab CCTV menampilkan 57 marker. Klik koordinat baru pada peta memperbarui URL/koordinat ringkasan, membuka tab Cuaca, menghapus marker CCTV, dan tidak membuka pemutar kamera.
- 320 × 568: snap detail 90%, panel terlihat 297px dengan area gulir 129px, tombol tutup terjangkau, tidak ada overflow horizontal. Pencarian berukuran 288px; pencarian Sumobito menghasilkan desa/kecamatan tanpa hasil CCTV. Memilih Plosokerep menutup dialog dan memindahkan lokasi prakiraan ke desa tersebut.
- `git diff --check` pada file scope tidak menemukan kesalahan whitespace. Tidak menjalankan build produksi, typecheck, lint, atau full suite.

## Status

Implementasi dan pemeriksaan error lokal selesai. Belum commit, push, atau deploy untuk perubahan UX ini; tidak ada perintah terbaru untuk menerbitkannya. Perubahan lokal lain tetap dipertahankan.

Panduan yang dibaca: motion, animate/recipes, responsive/patterns, React Vercel, dan dokumentasi lokal Next.js use-client. Tidak ada perubahan database atau dependensi baru.

## Push, deployment, dan verifikasi domain utama

- Pengguna kemudian memerintahkan push dan memastikan deployment domain utama berjalan baik.
- Enam file source scope UX dikomit sebagai `8c654d8727d5eeedfe261f9862622b02fd0844d9` dan dipush ke `origin/main`. SHA lokal dan remote sama. Perubahan lokal lain serta checkpoint tetap di luar commit.
- Push otomatis memicu integrasi Git–Vercel; tidak memerlukan perbaikan akses tambahan atau deployment manual kedua.
- Deployment produksi: https://vercel.com/losta-mastas-projects/pantaujombang/6LExN7rZ6jm5hh3jtqh3VZaduBDb
- Build Vercel selesai: status GitHub `success`, konteks `Vercel`, deskripsi `Deployment has completed`. Dashboard menampilkan alias `https://pantaujombang.web.id/`.
- HTTP `https://pantaujombang.web.id/cuaca` menghasilkan 200 dengan markup petunjuk peta baru. Pembacaan DOM pada domain utama memastikan lima menu (Beranda, Kamera, Peta, Favorit, Cuaca), tombol Cuaca aktif, tombol tutup panel baru, serta marker CCTV default 0.
- Pada 390 × 844, simulasi TouchEvent berhasil membuka, meringkas, dan menutup panel; tombol Cuaca membuka kembali. Memilih tab CCTV menampilkan 57 marker. Klik titik baru memperbarui koordinat, mengaktifkan tab Cuaca, menyembunyikan seluruh marker CCTV, dan tidak membuka pemutar kamera.
- Pada 320 × 568, panel detail terlihat 297px, area gulir 129px, konten dapat digulir, dan tidak ada overflow horizontal. Konten prakiraan model berhasil dimuat; tidak ada pesan kegagalan prakiraan pada pemeriksaan tersebut.
- Pengujian gesture memakai simulasi sentuh browser, bukan perangkat fisik. Tidak mengambil screenshot/snapshot, menjalankan build/tes lokal tambahan, atau memakai CUA. Tab produksi ditinggalkan pada halaman Cuaca dengan viewport 390 × 844.
- Status akhir: push/deployment selesai dan perubahan terverifikasi pada domain utama; tidak ada pekerjaan deployment tersisa.
