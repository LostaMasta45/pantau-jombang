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

## Lanjutan: UI cuaca Maps dan popup lokasi

- Skill dibaca: typo (Impeccable typeset, Taste type), komponen (visual workflow, katalog), responsive, Vercel React. Panduan Next lokal: Client Components dan CSS. Font lokal Plus Jakarta Sans dan token tema dipertahankan; tanpa paket/font baru.
- Cuaca kamera: header berlabel, konteks lokasi terpisah, selector Radix yang sama dengan workspace, ritme spacing16/24px, judul/angka/timeline lebih terstruktur. Ringkasan hujan Maps mendapat hierarki status/legenda dan footer aksi yang lebih jelas.
- Workspace: sidebar desktop360px, kontrol dan metadata lebih terbaca, suhu64-80px, metrik berkolom, kartu jam76px. aria-pressed kartu jam disamakan dengan tampilan pilihan.
- Dialog lokasi: header/footer tetap, badan form bergulir, tinggi mengikuti VisualViewport. CSS selector dipindah ke components/weather/location-region-selector.css agar tersedia juga di Maps. Popup portaled z-index2200, collision-aware, mengikuti lebar trigger, daftar dapat bergulir.
- Riset docs publik, bukan pengamatan visual demo: [Radix Select](https://www.radix-ui.com/primitives/docs/components/select), [Base UI Select](https://base-ui.com/react/components/select), [React Aria Select](https://react-aria.adobe.com/Select). Source publik tanpa akun. Radix dipilih karena terpasang dan sesuai dialog; Base UI terpasang tetapi migrasi tidak diperlukan; React Aria perlu dependensi baru. Lisensi resmi dibaca: [Radix MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE), [Base UI MIT](https://github.com/mui/base-ui/blob/master/LICENSE), [React Aria Apache-2.0](https://github.com/adobe/react-spectrum/blob/main/LICENSE). Styling lokal dibuat sendiri, tidak menyalin demo.
- Pemeriksaan bug melalui Chrome DevTools MCP pada browser terhubung; Local State mengidentifikasi Profile1 Reza / reza.nur.h45@gmail.com. Tanpa CUA/screenshot/snapshot. Dialog320x667: x12,y12,w296,h643,bottom655. Dropdown21 kecamatan dalam layar, terportal, gulir268/1020px. Pilihan terakhir Ngusikan via keyboard berhasil dan desa kosong. Landscape844x390: dialogy12,h366,bottom378; popupdesa y12,h194,bottom206; item terakhir Asemgede dapat difokus/digulir.
- Desktop viewport aktual1920x1200: dialog512x732 dalam layar, sidebar360; dropdown dark dalam viewport dengan warna tema dan font lokal. Maps kamera147: desktop badan gulir505/1042px, tanpa overflow horizontal; popup terportal dalam viewport dan hit-test berhasil. Mobile390x844: tanpa overflow horizontal; popup x38,y428,w314,h384,bottom812. Ringkasan hujan mobile390x844: dialogx0,y16,w390,h828,bottom844; badan gulir615/647px; footerbottom843 dan aksi16px. Console error Maps kosong saat pemeriksaan. git diff --check scope bersih (peringatan normal LF/CRLF).
- Batas verifikasi: DOM/style/keyboard, bukan screenshot atau penilaian visual menyeluruh. Keyboard virtual perangkat fisik belum diperiksa. Tanpa build/lint/typecheck/full suite; tanpa push/deploy. Dev lokal3012 aktif.
- File: app/cuaca/workspace.css; components/weather/{camera-weather.tsx,location-region-selector.tsx,location-region-selector.css,point-forecast.tsx,weather-panels.tsx,weather-shared.css,weather-workspace.tsx}. Perubahan homepage/brand/config/data sebelumnya dipertahankan.

## Revisi font popup cuaca

- Permintaan lanjutan: mengganti font, mengurangi teks kecil yang ramai/padat, dan menata jarak. Font popup/kamera cuaca diganti menjadi Inter variable Latin yang di-host lokal (Fontsource @fontsource-variable/inter5.3.0, WOFF2 48.256bytes). Lisensi OFL-1.1 disertakan pada public/fonts/Inter-LICENSE.txt; tidak menambah paket atau request font pihak ketiga saat runtime.
- Inter berlaku pada cuaca kamera, dialog lokasi, dropdown portaled, ringkasan hujan, informasi sumber, menu/pengaturan cuaca. Font halaman lainnya dipertahankan. Input/tombol mengikuti font panel.
- Bobot400/500/600, isi16px, metadata14px, heading20-24px; line-height1.6-1.7; field/group24px, label8px, baris pilihan minimal48px. Label kapital PRAKIRAAN LOKAL/JELAJAHI CUACA JOMBANG/PRAKIRAAN DESA dan hint selector berulang dihapus; instruksi dipadatkan. Mekanisme portal/scroll/collision dari perbaikan sebelumnya dipertahankan.
- Riset font: https://fontsource.org/fonts/inter/use ; lisensi upstream https://github.com/rsms/inter/blob/master/LICENSE.txt . Tidak menyalin komponen eksternal baru.
- Pemeriksaan sesi ini hanya source dan metadata aset/lisensi unduhan. Tidak menjalankan browser/screenshot/build/typecheck/lint/full suite karena tidak ada error baru yang dilaporkan. Geometri setelah pergantian font belum diverifikasi ulang. Perubahan lokal tanpa push/deploy.

## Inter pada antarmuka utilitas, kecuali homepage

- Pengguna meminta memperluas Inter ke area yang membutuhkan, dengan pengecualian homepage. Inter lokal kini dipakai untuk workspace Maps/Kamera (/pantau dan /baru), workspace Cuaca, loader masuk Cuaca, filter kamera, pemilih cluster/tooltip lokasi, dialog/menu/select/tooltip explorer dan kontrol formulir. Dock menggunakan Inter hanya saat body memuat workspace Maps/Cuaca melalui :has; saat homepage font dock kembali mengikuti aturan sebelumnya.
- Tidak mengubah body/root font, app/layout.tsx, homepage, komponen ringkasan cuaca homepage, atau font brand. Asset/lisensi Inter dari revisi sebelumnya dipakai ulang; tidak ada paket/unduhan tambahan.
- File font eksplisit diganti pada app/baru/workspace.css, app/cuaca/{workspace.css,weather.css}, app/pantau/explorer.css, components/baru/{mobile-camera-filter.css,camera-cluster-dialog.css}, components/weather/weather-entry.css; inheritance terarah pada components/weather/weather-shared.css.
- Pemeriksaan source saja untuk cakupan selector dan pewarisan. Tidak menjalankan browser/build/lint/typecheck/tes rutin karena tidak ada error baru. Perubahan tetap lokal, tanpa push/deploy.

## Perbaikan popup lokasi HP: centered VisualViewport

- Keluhan pengguna: popup Pusat Jombang masih terpotong pada HP, minta posisi tengah. Reproduksi sebelum edit pada viewport aktual393x852: dialogx12,y12,w369,h687,bottom699; pusat70px di atas pusat layar. Source memakai top12px dan translate horizontal saja pada mobile, serta wrapper dialog generik dengan aturan posisi campuran.
- LocationDialog baru memakai Radix Portal/Overlay/Content terpasang. Wadah fixed flex memusatkan dialog di VisualViewport, termasuk width/height/offsetLeft/offsetTop; pembacaan awal useLayoutEffect, pembaruan resize/scroll dibatch requestAnimationFrame dan dibersihkan saat unmount. Content relative tanpa aturan transform dialog generik; max-height100% area aman, hanya badan form bergulir. Z-index2000/2001 di atas dock; dropdown2200 tetap di atas dialog. Tombol tutup44px; input16px. Pada pointer coarse fokus awal ke dialog, sehingga keyboard tidak otomatis terbuka sebelum pengguna menyentuh pencarian. Container query tinggi440px merapikan header/footer untuk keyboard/landscape.
- Hapus effect pengukuran lama dan aturan top/translate/max-height khusus lokasi pada workspace.css. Font Inter, struktur form, pemilihan wilayah, GPS dan homepage dipertahankan. Tidak menambah paket.
- Chrome DevTools MCP, pembacaan DOM/geometri terarah tanpa screenshot/snapshot/CUA:393x852 dialogx12,y82,w369,h687, centerError0, seluruh dialog dalam viewport, input tidak otomatis fokus.320x667 dialogx12,y12,w296,h643,bottom655, centerError0; badan431/498px bergulir dan dropdown dalam layar.844x390 dialogx134,y12,w576,h366,bottom378, centerError0; badan238/482px bergulir, hit-test tombol tutup berhasil, input16px.
- Simulasi keyboard dengan override sementara properti VisualViewport (dibersihkan setelahnya): tinggi320,offsetTop180; dialogy192,h296,bottom488, centerError0, tombol tutup dalam area terlihat, badan168/482px. Dropdowny307,h181,bottom488 masih dalam area terlihat. Ini simulasi ukuran keyboard, bukan uji keyboard perangkat fisik.
- Klik Pusat Jombang menutup dialog, memperbarui lokasi dan mengembalikan fokus trigger. Console error kosong pada pemeriksaan. CSS baru awalnya belum terpasang via HMR; satu reload memuat stylesheet dan pemeriksaan dilakukan pada hasil sesudah reload.
- git diff --check bersih. Tidak menjalankan build/typecheck/lint/full suite. File: components/weather/location-dialog.{tsx,css}, components/weather/weather-workspace.tsx, app/cuaca/workspace.css. Perubahan lokal; belum push/deploy untuk perbaikan ini.
