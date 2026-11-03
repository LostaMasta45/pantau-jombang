# Login pengelola — 3 November 2026

## Audit dan arah desain

Audit source awal: login adalah kolom sempit dengan logo, judul, pesan kedaluwarsa dan form berurutan tanpa konteks visual. Error tautan tetap ditampilkan bersama form login, sedangkan pemulihan berada di tombol terpisah. Halaman belum memiliki hierarki antara konteks kota dan tugas masuk; tidak ada kontrol tampilkan password. Temuan ini berasal dari source, bukan screenshot.

Pilihan akhir adalah komposisi dua panel: foto Ringin Contong milik pengguna dan konteks ruang pengelola pada bidang hijau gelap; form lapang pada bidang warna tema. Pada layar sempit, panel foto menjadi header pendek dan form tetap satu kolom. BrandLogo, ThemeToggle, Plus Jakarta Sans, warna semantik terang/gelap dan foto lokal dipakai ulang. Tidak ada data kamera atau indikator koneksi fiktif pada login.

## Perbandingan komponen

Dokumentasi, contoh source yang dipublikasikan dan ketentuan diakses tanpa akun. Tidak ada instalasi kit maupun penyalinan source komponen; implementasi dibuat khusus proyek. Riset berfokus pada tiga kandidat form, bukan seluruh 32 sumber.

| Kandidat | Akses dan lisensi | Integrasi dan keputusan |
| --- | --- | --- |
| [shadcn login-02 / two-column login](https://ui.shadcn.com/blocks/login) | Blok login dan source publik gratis; [MIT](https://raw.githubusercontent.com/shadcn-ui/ui/main/LICENSE.md). | React, Tailwind, primitive Button/Input/Label dan Lucide. Pola foto + form paling sesuai untuk pembagian konteks dan tugas. Menjadi inspirasi komposisi utama; memakai komponen serta CSS proyek sendiri, tanpa menjalankan installer. Adaptasi relatif kecil karena primitive proyek sudah tersedia. |
| [Aceternity Signup Form](https://ui.aceternity.com/components/signup-form) | Halaman komponen publik dalam koleksi Free/Pro. [Lisensi resmi](https://ui.aceternity.com/licence) adalah lisensi Aceternity, bukan MIT; membatasi redistribusi source/template. Ketentuan per item gratis tidak diasumsikan sama dengan Pro. | React, Motion, Tailwind, label Radix dan utility styling. Input memiliki perhatian pada feedback interaksi, tetapi form signup, OAuth dan hover dekoratif tidak diperlukan. Tidak dipasang atau disalin; focus ring dan kontrol password dibuat sendiri. |
| [daisyUI Hero with form](https://daisyui.com/components/hero/#hero-with-form) | Dokumentasi/source contoh publik; library inti [MIT](https://raw.githubusercontent.com/saadeghi/daisyui/master/LICENSE). Produk template berbayar terpisah. | CSS/Tailwind plugin, tanpa provider React. Konteks dan form mudah ditumpuk pada mobile. Tidak dipasang karena menambah sistem tema kedua untuk satu halaman; pola susunan responsif dipelajari sebagai alternatif. |

[Magic UI Animated Grid Pattern](https://magicui.design/docs/components/animated-grid-pattern) juga diperiksa sebagai aksen. Tidak digunakan: animasi background berulang tidak membantu pengguna masuk. Grid CSS statis yang sangat samar dibuat sendiri. Halaman Flowbite login diblokir HTTP 403; tidak dihitung sebagai kandidat yang berhasil diperiksa.

## Implementasi

- `components/admin/auth-form.tsx` dan `auth-page.module.css`: satu komponen untuk login, pemulihan, konfirmasi aktivasi dan pembuatan password. Email dipertahankan saat berpindah login/pemulihan; state loading/error/sukses terbaca, label input eksplisit, tombol sentuh dan fokus tersedia. Password tidak dikirim melalui GET: form memakai POST, dan input/submit menunggu hydration.
- Menggunakan Motion/Framer Motion yang sudah terpasang (`motion` 14.9.0 melalui `motion/react`, MIT). Tidak ada dependensi atau provider tema baru. `LazyMotion`, `m`, `AnimatePresence` dan `useReducedMotion` menangani entrance singkat, perubahan state dan feedback tekan tombol. Transform/opacity, ease `[0.23,1,0.32,1]`, 160–250 ms, stagger 50 ms. Reduced motion menghilangkan perpindahan dan spinner berputar; hover hanya pada fine pointer.
- `app/auth/confirm/page.tsx`: GET menampilkan konfirmasi; token hanya ditukar melalui POST eksplisit di `/api/admin/auth/activate`. Preview atau pembukaan ulang halaman konfirmasi tidak menghabiskan token.
- `requestOrigin` mempertahankan Host browser untuk redirect callback, URL pemulihan dan pemeriksaan origin. Navigasi setelah POST aktivasi memakai path relatif. Origin berbeda tetap ditolak. Metadata/proxy mengirim kebijakan tanpa referrer dan tanpa cache.

## Bukti dan batas

Error awal direproduksi dengan tautan valid: konfirmasi mengembalikan redirect `http://localhost:3012/admin/password` untuk permintaan ke `http://127.0.0.1:3012`. Dengan cookie dipasang manual pada host semula, form password dapat dibuka; ini membuktikan masalah perpindahan host.

Pemeriksaan HTTP terarah mengonfirmasi dua GET tidak mengonsumsi token/tidak membuat sesi, POST aktivasi membuat sesi, form password dapat diakses dengan sesi, token yang sudah digunakan mendapat 410, origin berbeda mendapat 403, dan callback error mempertahankan host. Pada Chrome profil yang sudah tersambung, percobaan submit terlalu awal menemukan fallback GET sebelum hydration; form kemudian diberi metode POST dan readiness gate. Percobaan ulang konfirmasi berhasil membuka `/admin/password` pada `127.0.0.1` dengan dua field password. Password pemilik belum diisi atau diubah oleh agent.

Tidak ada build, typecheck, lint, full suite, screenshot, audit visual lintas viewport atau pengujian animasi/perangkat fisik. Pengujian browser hanya untuk error aktivasi dan sesi. Desain responsif/reduced motion ada di source, bukan klaim hasil sertifikasi atau kesetaraan demo. Tidak ada commit, push atau deployment.
