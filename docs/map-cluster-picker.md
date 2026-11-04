# Pemilih kelompok kamera — 4 November 2026

## Scope dan keputusan

Pengguna mengonfirmasi bahwa yang diubah adalah kelompok angka kamera di peta. `/pantau` dan `/baru` memakai `components/baru/camera-map.tsx` yang sama. Implementasi lokal; tidak push/deploy.

Audit source: kelompok sebelumnya hanya menampilkan angka dan melakukan zoom/spiderfy saat diklik. Nama lokasi tidak tersedia pada kelompok. Arah desain: konteks lokasi sebelum klik, popup dengan hierarki judul/pencarian/daftar, foto berlabel arsip, satu aksi sekunder untuk memperbesar area. Warna mengikuti token tema Jombang. Nama dari katalog; tidak menebak batas wilayah administratif.

## Riset komponen

Dokumentasi komponen dan source lisensi dibaca; demo tidak dijalankan di browser. Cakupan tiga sumber yang relevan, bukan seluruh katalog komponen.

| Kandidat | Akses dan lisensi | Integrasi dan keputusan |
| --- | --- | --- |
| [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | Primitive OSS gratis, dokumentasi/source tanpa akun, [MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE) | Dipilih: `radix-ui` sudah terpasang, wrapper Dialog lokal sudah ada. Menggunakan portal, fokus, Escape, dan scroll lock bawaan; desain CSS sendiri. Tidak menambah provider atau dependensi. Notice wrapper shadcn tetap di `components/ui/LICENSE.md`. |
| [Headless UI Dialog](https://headlessui.com/react/dialog) | OSS gratis, dokumentasi/source tanpa akun, [MIT](https://github.com/tailwindlabs/headlessui/blob/main/LICENSE) | React dan `@headlessui/react`, styling sendiri. Bisa digunakan untuk pola yang sama, tetapi menambah fondasi dialog kedua tanpa manfaat yang diperlukan. Tidak dipasang/disalin. |
| [Mantine Modal](https://mantine.dev/core/modal/) | Komponen core OSS gratis, dokumentasi/source tanpa akun, [MIT](https://github.com/mantinedev/mantine/blob/master/LICENSE) | Membutuhkan Mantine core/provider/styles; hooks opsional untuk disclosure. Lebih banyak adaptasi tema daripada memakai wrapper yang ada. Tidak dipasang/disalin. |

Lisensi diverifikasi melalui raw source resmi. Komposisi popup ditulis sendiri; tidak menyalin blok demo. Komponen bersifat client dan menerima data katalog yang sudah tersedia.

## Implementasi

- `components/baru/camera-map.tsx`: nama contoh pada kelompok, preview empat nama saat hover/fokus, label pembaca layar, klik/Enter/Space membuka daftar anggota kelompok. Zoom dipindahkan ke aksi eksplisit di popup. Anggota mengikuti filter peta aktif.
- `components/baru/camera-cluster-dialog.tsx`: pencarian nama/alias/kategori/nomor, daftar kamera dengan thumbnail yang sudah ada, kategori dan nomor kamera, kondisi hasil kosong, membuka player yang sama, tombol memperbesar area. Fokus kembali ke kelompok/peta saat ditutup; tidak mengambil fokus dari detail kamera yang baru dibuka. Pada HP fokus awal ke judul agar keyboard tidak otomatis menutupi daftar.
- `components/baru/camera-cluster-dialog.css`: modal desktop, lembar bawah pada HP, konten daftar dapat digulir, token terang/gelap. CSS transform/opacity 240 ms masuk dan 160 ms keluar; reduced motion menggunakan fade 100–120 ms, hover hanya pada pointer halus. Tidak perlu paket Motion tambahan untuk transisi ini.

## Pemeriksaan dan checkpoint

Skill yang dibaca: komponen beserta visual-workflow/sources, motion beserta animate/RECIPES, vercel-react-best-practices. Panduan Next lokal server/client dan CSS telah dibaca. Source wrapper Dialog, thumbnail, katalog, serta event cluster/keyboard Leaflet ditinjau untuk integrasi.

Tidak menjalankan build, typecheck, lint, tes, browser, atau screenshot: mengikuti preferensi pengguna untuk tidak menjalankan pemeriksaan rutin tanpa error aplikasi. Tampilan dan perilaku runtime belum diverifikasi. Tidak ada perubahan Supabase, dependensi, atau data kamera. Perubahan pengguna lain yang sudah ada dipertahankan.
