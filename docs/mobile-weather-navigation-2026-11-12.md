# Navigasi dan cuaca mobile ‚Äî 12 November 2026

Implementasi lokal, tanpa push/deploy. Perubahan lokal yang sudah ada dipertahankan.

## Perubahan

- Dock tetap di root layout. Tujuan pending bertahan selama perpindahan pathname sampai controller tujuan siap; fallback memakai URL, bukan controller halaman lama. Clearance loader memakai token ukuran dock dan safe area yang sama.
- CameraWeather memakai state buka terkontrol tanpa mengubah key atau posisi player. Pilihan kecamatan/desa tetap di komponen yang sama saat ditutup. Penggantian kecamatan mengosongkan desa; hook yang sudah ada mengabaikan respons request lama dan menyembunyikan data URL sebelumnya.
- Panel membuka ruang di atas dock. Player tidak menyusut, rasio 16:9 dan gambar contain. ResizeObserver mengukur ruang yang tersisa: cuaca bergulir sendiri bila tersedia minimal 180px, selain itu seluruh isi panel memakai satu gulir. Drag tetap hanya pada handle kamera.
- Radar memakai Base UI Drawer pada mobile dan dialog yang sudah ada pada desktop. Header/footer tetap, isi bergulir, satu CTA ke `/cuaca?radar=1`, waktu riwayat terbaru dalam WIB, legenda dari rain-palette proyek, status lokal dan retry. Sumber beserta atribusi provider dipindahkan ke rincian ‚ÄúSumber data‚Äù. Fokus diarahkan kembali ke pemicu.
- Plus Jakarta Sans lokal dipertahankan: judul 1.25rem, isi/field 1rem, metadata .875rem, suhu dominan, angka tabular dan leading 1.6 pada uraian. Tidak menambah font atau UI kit.
- Atribusi OSM tetap terlihat, ukuran 12px pada strip di atas dock; panel compact menyisakan strip tersebut. Kontrol kiri tetap memperhitungkan overlap panel. Tidak mengganti tile, API, atau database.

## Pemeriksaan aktual dan batasnya

- Dev server lokal berjalan di `http://127.0.0.1:3012`.
- Request `/pantau` dikompilasi Next dev dan menghasilkan HTTP 200, tanpa error kompilasi pada output yang diperiksa. Ini bukan pemeriksaan interaksi atau typecheck.
- `git diff --check` untuk file implementasi yang berubah tidak melaporkan masalah whitespace.
- Chrome DevTools MCP tidak tersedia dalam tool aktif. Profil Chrome `Profile 1` terkonfirmasi bernama Reza dengan akun yang diminta. Playwright dipasang hanya di direktori TEMP, lalu dicoba ke endpoint Chrome yang sudah ada: WebSocket terhubung tetapi CDP tidak menjawab sampai timeout 12 detik. Tidak membuka profil lain atau memakai CUA.
- Belum terverifikasi lewat browser: transisi koneksi lambat, pembatalan navigasi, identitas DOM player/map, scroll/hit-testing pada 320√ó667 dan 390√ó844, landscape, pembesaran teks, desktop, safe area, tema, fokus keyboard, serta simulasi request gagal/race desa. Pemeriksaan source tidak membuktikan hasil visual atau perilaku perangkat.
- Tidak menjalankan full suite, build, lint, typecheck, screenshot, atau E2E.

## Konteks untuk lanjutan

File utama: `components/mobile-nav.tsx`, `components/map-loading.css`, `components/baru/floating-viewer.tsx`, `components/camera-detail-panel.tsx`, `components/weather/camera-weather.tsx`, `components/weather/radar-summary-dialog.tsx`, `components/weather/weather-panels.tsx`, `components/weather/weather-shared.css`, `app/baru/workspace.css`.

Sudah dibaca: skill typo beserta referensi Impeccable typeset/Taste type, responsive, vercel-react-best-practices, AGENTS.md proyek, dan panduan Next lokal `loading.md`. Lanjutkan verifikasi browser melalui koneksi Chrome Reza saat MCP/CDP tersedia; tidak perlu mengulang investigasi source atau menjalankan pemeriksaan luas tanpa error baru.

## Lanjutan: tulisan homepage dan dock saat berganti menu

- Tulisan homepage memakai peran 16px untuk informasi utama, 14px untuk pendukung, dan 13px untuk label. Jumlah katalog tetap dinamis (76 saat diperiksa), ditata sejajar dengan informasi tanpa akun. Tautan ìKenali sudut kotamuî, caption menara, catatan kamera, label cuaca, footer, dan penjelasan statistik diperbesar serta diberi ritme baris yang konsisten. Heading utama, font lokal, warna tema, dan komposisi halaman dipertahankan.
- Petunjuk model 3D menjadi bahasa Indonesia dengan instruksi mouse dan sentuhan terpisah lewat media query pointer, petunjuk tambahan di baris kedua, tombol ìAtur ulangî, dan ruang caption yang disisihkan dari kanvas.
- Ditemukan lewat source: fallback `/pantau/loading.tsx` selalu memakai MapLoading untuk semua query, dan dock mengganti node tautan menjadi tombol saat controller terdaftar. Sekarang fallback membaca tujuan navigasi bersama/URL dan hanya menampilkan loader untuk Peta; node tautan serta SVG dipertahankan untuk semua menu.
- Dock mempunyai aturan posisi/display sendiri di stylesheet root. Loader peta/cuaca mobile berada pada z-index 40, dock pada 45, sehingga dialog modal tetap di atas dock dan dock tetap di atas loader. Return Beranda internal tidak menampilkan intro lagi. Pending dibatalkan pada popstate.
- Pemeriksaan regresi terarah di React + Happy DOM, paket bantu hanya di TEMP: 298 assertion navigasi/identitas node pada light/dark berhasil; 30 pemeriksaan cascade CSS pada lebar 320, 390, 844 berhasil; return Beranda tidak memasang dialog intro dan mempertahankan lima SVG pada kedua tema. Ini simulasi DOM, bukan Chrome, pengukuran geometri, atau verifikasi visual.
- HTTP lokal homepage dan `/pantau?view=list&favorites=1` menghasilkan 200. Diff whitespace yang diperiksa bersih. Tidak menjalankan build, lint, typecheck, atau full suite.
- Chrome DevTools MCP masih tidak tersedia. Upaya Playwright ke endpoint profil Reza yang sudah ada kali ini gagal pada koneksi WebSocket. Verifikasi visual/klik browser nyata pada terang/gelap tetap tertunda; tidak beralih profil dan tidak memakai CUA.
- File lanjutan: `components/explorer-route-loading.tsx`, `app/pantau/loading.tsx`, `components/mobile-nav.tsx`, `components/mobile-nav.css`, `components/home-welcome.tsx`, `components/weather/weather-entry.css`, `app/page.tsx`, `app/home.css`, `components/home-landmark-model.tsx`, `components/weather/home-weather-summary.css`, `components/home-footer.module.css`, `components/public-visitor-stats.module.css`.
- Seluruh perubahan tetap lokal, tanpa push/deploy.

## Lanjutan: pilihan wilayah pada form lokasi Cuaca

- Form pencarian lokasi di header Cuaca memakai `LocationRegionSelector` khusus. Native select dalam dialog diganti dengan Radix Select dari dependensi yang sudah ada; panel cuaca kamera tetap menggunakan selector sebelumnya.
- Pilihan dirender melalui portal di luar dialog yang bergulir, memakai position popper/collision padding 12px, lebar mengikuti trigger dan dibatasi viewport. Popup flex dengan tinggi tersedia, viewport min-height 0 dan gulir sendiri agar tombol gulir tidak menutupi pilihan terakhir. Nama bisa membungkus, teks 16px, field satu kolom, target pilihan minimal 48px, token tema terang/gelap dipertahankan.
- Perilaku kecamatan/desa dan kontrak API tidak berubah: kecamatan baru mengosongkan desa dan pending lama, desa baru memulai permintaan lokasi.
- Pemeriksaan regresi terarah memakai Radix Select asli di dalam Radix Dialog pada Happy DOM: 24 assertion berhasil untuk kedua tema, mencakup portal di luar dialog overflow hidden, pembukaan via keyboard, penggantian kecamatan, reset desa, filter daftar desa, pemilihan item terakhir, serta penutupan popup. Harness awal perlu melengkapi global HTMLFormElement milik simulator; setelah dilengkapi pemeriksaan berhasil. Ini bukan bukti geometri atau visual browser.
- Chrome DevTools MCP tidak tersedia; koneksi Playwright profil Reza sebelumnya gagal. Pemeriksaan pemotongan secara visual/ukuran viewport aktual masih belum dilakukan. Tidak memakai CUA atau profil lain; tidak menjalankan full suite/build/lint/typecheck. Perubahan lokal saja.
- File: `components/weather/location-region-selector.tsx`, `components/weather/weather-workspace.tsx`, `app/cuaca/workspace.css`.
