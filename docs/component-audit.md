# Audit komponen dan kontras — 3 November 2026

## Masalah dan keputusan

Tombol header **Mulai pantau** memakai `Button asChild`, sehingga elemen akhirnya adalah tautan. Inspeksi CSSOM dan computed style di Chrome menunjukkan reset global `a { color: inherit }` berada di luar cascade layer dan mengalahkan utility warna teks Button. Sebelum perbaikan, teksnya `rgb(28,41,46)` pada latar `rgb(20,95,76)` meskipun token teks tombol sudah putih. Di mode gelap masalah yang sama menghasilkan teks terang pada hijau muda.

Reset elemen dasar dipindahkan ke `@layer base`. Utility komponen kembali dapat menentukan warna, tanpa menambahkan pengecualian khusus pada satu CTA. Komposisi, ilustrasi bergerak Ringin Contong dan struktur homepage dipertahankan. Sistem aksi diperjelas: primary untuk tindakan utama, secondary netral, outline untuk alternatif, ghost untuk kontrol ringan dan destructive untuk tindakan berisiko.

## Referensi yang dibandingkan melalui skill komponen

Dokumentasi dan lisensi diakses langsung, tanpa akun. Demo eksternal tidak diuji interaktif dan tidak ada source tambahan yang disalin.

| Kandidat | Akses/lisensi | Kecocokan dan keputusan |
| --- | --- | --- |
| [shadcn Button varian Radix](https://ui.shadcn.com/docs/components/radix/button) | Source/komponen inti gratis, [MIT](https://raw.githubusercontent.com/shadcn-ui/ui/main/LICENSE.md). | Sudah sesuai stack React/Tailwind/Radix Slot proyek. Dipertahankan dan diperbaiki secara lokal: hierarki varian, fokus, warna, border dan default type button. Tidak menjalankan installer atau menyalin versi baru. Biaya adaptasi kecil karena fondasi sudah digunakan. |
| [Radix Themes Button](https://www.radix-ui.com/themes/docs/components/button) | Dokumentasi/source publik, [MIT Themes](https://raw.githubusercontent.com/radix-ui/themes/main/LICENSE). | Menawarkan varian solid/soft/outline dan high contrast. Referensi konsistensi semantik; tidak dipasang karena membutuhkan paket Themes, CSS dan Theme provider tambahan, sementara primitive Radix proyek sudah bekerja. |
| [Mantine Button](https://mantine.dev/core/button/) | Library inti gratis, [MIT](https://raw.githubusercontent.com/mantinedev/mantine/master/LICENSE); produk template terpisah. | Pola variant/loading/disabled dan tombol sebagai link relevan. Tidak dipasang karena core/hooks, provider dan stylesheet menambah sistem tema kedua. Interaksi asli proyek dipertahankan. |

Riset berfokus pada komponen yang menjawab masalah tombol dan konsistensi kontrol. Tidak mengklaim memeriksa seluruh 32 sumber katalog.

## Cakupan source dan implementasi

- `components/ui/button.tsx`: link/button memakai pasangan warna semantik; secondary menggunakan permukaan netral dan tidak lagi merujuk variabel biru yang tidak tersedia. Outline, ghost dan destructive memiliki warna eksplisit. Button native memiliki default `type="button"`; submit yang ditetapkan eksplisit tetap submit. Ukuran sentuh minimal 44 px dipertahankan.
- `components/ui/input.tsx`: teks input eksplisit, permukaan serta state disabled mengikuti tema, border/fokus lebih jelas dan ukuran font mobile tetap 16 px.
- `components/ui/badge.tsx`: secondary mendapat token yang tersedia, ghost memiliki warna eksplisit dan destructive menggunakan pasangan latar/teks yang sesuai tema.
- `components/ui/dialog.tsx`: warna teks/border eksplisit, batas tinggi viewport dan scrolling konten, fokus tombol tutup serta label penutupan netral. Radix tetap mengelola fokus dan keyboard.
- `components/ui/explorer-controls.tsx`: Select/Tooltip diperiksa dari source; primitive dan manajemen keyboard dipertahankan. Dialog filter mobile diperiksa dalam browser.
- Token tema menyediakan warna teks/hover destructive dan secondary; override warna global berdasarkan `data-variant` yang terlalu luas dihapus. Token border input dibedakan dari border kartu dekoratif. Form native admin dan wrapper input login mengikuti token input tersebut.

Tidak ada dependensi baru, penggantian UI kit, perubahan database atau deployment.

## Pemeriksaan terarah

Dilakukan karena pengguna melaporkan error kontras dan meminta pemeriksaan seluruh komponen:

- Beranda, daftar penjelajah, ringkasan admin, privasi dan login dibaca melalui Chrome DevTools pada sesi Chrome yang sudah terhubung. Warna teks yang terukur diperiksa dalam mode terang dan gelap. Tidak ditemukan pelanggaran ambang kontras pada teks antarmuka dalam keadaan yang diperiksa setelah perbaikan. Ornamen `aria-hidden`, teks tersembunyi untuk screen reader dan kontrol nonaktif tidak dinilai sebagai teks normal pada pemeriksaan DOM tersebut.
- Beranda dan dashboard pada lebar 390 px memiliki scrollWidth sama dengan viewport, tanpa overflow halaman. Daftar penjelajah dan dialog filter juga diperiksa pada lebar 390 px; pilihan kategori serta tombol Reset/Selesai/tutup tetap tersedia. Ini emulasi, bukan pengujian perangkat fisik.
- CTA header terukur putih pada hijau tua di mode terang dan hijau gelap pada hijau muda di mode gelap. Rasio pasangan warna: 7,58:1 dan 8,37:1. Pasangan hover primary dihitung 10,01:1 dan 11,35:1. Pasangan destructive dihitung 6,23:1 dan 7,63:1; disabled 5,30:1 dan 4,85:1. Perhitungan token tidak diklaim sebagai interaksi hover/disabled yang dijalankan untuk setiap tombol.
- Token border input terhadap permukaan input dihitung 3,36:1 di mode terang dan 3,35:1 di mode gelap.
- Emulasi viewport sementara di tab audit dihapus dan tema tidak disimpan ulang ke localStorage.

Tidak ada build, typecheck, lint, full suite, Lighthouse, pengujian semua kamera, pengiriman form akun, perubahan hak akses atau audit setiap kombinasi state. Pemeriksaan warna DOM mengasumsikan komposisi warna latar solid; tidak membuktikan kontras terhadap semua kemungkinan frame video/foto atau seluruh perilaku aksesibilitas. Screenshot dan sertifikasi aksesibilitas tidak dibuat.
