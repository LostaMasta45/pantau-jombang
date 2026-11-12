# Filter mobile dan kartu Cuaca — 5 November 2026

## Scope dan arah

Permintaan pengguna: perbaiki filter di samping pencarian yang terpotong pada HP, dan buat kartu beranda yang memperkenalkan fitur Cuaca. Gunakan skill komponen/motion, utamakan interaksi mobile, pertahankan brand hijau/merah. Tidak ada perintah push/deploy baru pada permintaan upgrade ini.

Filter menggunakan bottom sheet yang bisa ditutup dengan drag, daftar kategori yang bergulir, hitungan hasil, dan footer aksi yang tetap tersedia. Kartu Cuaca menjadi satu komposisi utama: judul dua warna, ilustrasi langit dan Ringin Contong, tiga kapabilitas, serta CTA besar. Pada HP, konten disusun vertikal; desktop memakai dua kolom.

## Riset kandidat

Dokumentasi dan lisensi berikut dibaca melalui web, tanpa akun. Tidak mengklaim telah menjalankan demo eksternal atau menelusuri semua 32 sumber.

| Kandidat | Akses / lisensi | Pertimbangan |
| --- | --- | --- |
| [Base UI Drawer](https://base-ui.com/react/components/drawer) | Dokumentasi/source gratis; [MIT](https://raw.githubusercontent.com/mui/base-ui/master/LICENSE). React, `@base-ui/react`; styling sendiri. | Dipilih: versi 1.9.0 sudah terpasang untuk panel cuaca; mendukung gesture, portal, fokus, modal, dan drawer tanpa membawa tema baru. |
| [shadcn/ui Drawer](https://ui.shadcn.com/docs/components/base/drawer) | Dokumentasi/source gratis; [MIT](https://raw.githubusercontent.com/shadcn-ui/ui/main/LICENSE.md). Varian Base UI memakai fondasi yang sama. | Wrapper tambahan tidak diperlukan. Catatan positioned body untuk backdrop iOS diterapkan secara terbatas pada halaman explorer. |
| [Vaul](https://vaul.emilkowal.ski/) | Dokumentasi/source gratis; [MIT](https://raw.githubusercontent.com/emilkowalski/vaul/main/LICENSE.md). Paket drawer React tersendiri. | Alternatif gesture yang relevan, tetapi memerlukan dependensi tambahan ketika Base UI sudah tersedia. |
| [Magic UI Bento Grid](https://magicui.design/docs/components/bento-grid) | Komponen gratis/source publik; [MIT koleksi gratis](https://raw.githubusercontent.com/magicuidesign/magicui/main/LICENSE.md); produk Pro terpisah. | Inspirasi komposisi kartu fitur dan CTA. Implementasi sendiri memakai CSS proyek serta Motion yang sudah terpasang; tidak menyalin atau menginstal komponen Magic UI. |

Tidak ada dependensi baru. Notice paket Base UI tetap tersedia dalam paketnya; notice shadcn yang sudah ada tetap dipertahankan. Ilustrasi menggunakan artwork SVG lokal yang sama dengan loading Cuaca.

## Implementasi

- `components/baru/mobile-camera-filter.tsx`/CSS: Base UI Drawer portal ke body, lebar penuh hingga 560px, batas tinggi mengikuti viewport dinamis, safe area, fokus awal pada judul, tombol tutup, radio kategori, counts, Reset dan CTA hasil. Body explorer diposisikan relatif untuk pola modal iOS. Transisi transform 280ms dengan kurva drawer; backdrop opacity 200ms; reduced motion meniadakan transisi gerak.
- `components/baru/floating-viewer.tsx`: dialog filter lama diganti komponen baru. Counts per kategori mengikuti pencarian/favorit, tanpa dibatasi kategori yang sedang dipilih. Pilihan tetap langsung memperbarui hasil; footer menutup panel.
- `components/weather/home-weather-summary.tsx`/CSS: kartu pengenalan fitur dengan CTA 54px, ilustrasi kota/cuaca, dan status CAP BMKG yang tetap jujur saat loading/gagal. Motion hanya menggerakkan artwork ketika kartu dekat viewport; reduced motion dihormati. Polling peringatan hanya aktif saat kartu berada dekat viewport. Angka cuaca tidak direka untuk dekorasi.
- Perubahan beranda sebelumnya yang menghapus logo pada bagian Tentang masih ada di workspace lokal dan tidak dibatalkan.

## Pemeriksaan aktual

- Reproduksi error dengan Chrome DevTools MCP pada viewport 390 × 844: dialog lama `left=-195`, `right=195`, `top=-79`, lebar 390px; computed `translate=-50% -50%`. Penyebab konkret: utility translate dialog tengah tetap aktif pada panel mobile. Tidak mengambil screenshot/snapshot.
- Build produksi, termasuk TypeScript, berhasil setelah implementasi utama. Penyesuaian positioned body untuk iOS kemudian dimasukkan ke build produksi terbaru.
- Lanjutan sesi: Chrome DevTools MCP memakai koneksi Chrome yang sudah ada; konfigurasi lokal menunjukkan profil terakhir `Profile 1` sesuai akun Reza. Server produksi lokal pada port 3012 masih menyajikan komponen lama dari proses sebelum build; proses server proyek dimulai ulang memakai build yang sudah tersedia. Tidak menjalankan build ulang.
- Verifikasi DOM terarah pada 390 × 844: panel `left=0`, `right=390`, `top=91.6875`, `bottom=844`, computed `translate=none`; footer berada di dalam viewport dan fokus awal pada judul. Memilih Persimpangan mengubah CTA menjadi `Lihat 36 kamera`, sesuai jumlah kategori. CTA menutup panel dan fokus kembali ke tombol Filter.
- Verifikasi error panel pada 320 × 568: panel `left=0`, `right=320`, `top=10`, `bottom=568`; tidak ada overflow horizontal. Daftar kategori dapat digulir hingga opsi terakhir, sementara tombol hasil tetap di dalam viewport. Reset mengembalikan Semua dan CTA `Lihat 76 kamera`.
- Tidak mengambil screenshot/snapshot, menjalankan full suite/build/typecheck/lint ulang, atau melakukan push/deploy pada sesi lanjutan. Gesture tarik pada perangkat sentuh nyata dan tampilan kartu Cuaca belum diverifikasi secara visual. Tab lokal ditinggalkan pada beranda `/#cuaca`, viewport 390 × 844, untuk ditinjau pengguna.

## Status akhir sesi lanjutan

Implementasi lokal selesai dan pemeriksaan error filter yang tertunda sudah dilakukan. Tidak ditemukan kebutuhan perubahan source tambahan. Push/deploy tetap menunggu perintah eksplisit terbaru pengguna.

Pembaruan setelah perintah push/deploy: commit `de6ba02` sudah dipush. Deployment ditolak Vercel karena akses Git author; domain utama masih versi lama. Detail dan langkah tersisa ada di `docs/deployment-mobile-filter-weather-2026-11-05.md`.

Pembaruan akhir: GitHub `LostaMasta45` berhasil dihubungkan ke akun pemilik Vercel. Deployment produksi baru `4mJvYBhe4LALi2DqaS74Gnve7hGw` untuk commit `de6ba02` selesai. Domain utama sudah menyajikan kartu Cuaca dan filter baru; pemeriksaan DOM/interaksi terarah pada domain utama berhasil. Riwayat pemulihan dan bukti aktual ada di checkpoint deployment di atas.

## Panduan yang sudah dibaca

Skill komponen, katalog sumber, dan panduan visual-workflow dibaca pada sesi ini. Skill motion, animate/recipes, responsive, React Vercel, dan panduan lokal Next.js untuk Client Components sudah dibaca dalam percakapan ini dan digunakan kembali. Tidak menggunakan CUA, Supabase, atau agen tambahan.
