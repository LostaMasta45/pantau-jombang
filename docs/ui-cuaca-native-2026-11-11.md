# Panel Cuaca terpadu — 11 November 2026

## Hasil dan keputusan

- `WeatherWorkspace` tetap memiliki lokasi, frame, playback, kecepatan, lapisan hujan, dan parameter URL. Empat tab: Cuaca, Hujan, CCTV, Peringatan.
- Mobile: satu app bar, menu tambahan untuk bagikan/tema/sumber, navigasi khusus `native` 64px + safe area. Halaman lain tetap memakai navigasi sebelumnya.
- Sheet terkontrol `peek | half | expanded`: 128px / 52% / 90% dari workspace. Viewport di bawah 600px memakai 96px dan 90%. Minimize/swipe turun kembali ke peek. Handle mendukung klik, drag, dan keyboard.
- Kontrol waktu tetap di kaki sheet, termasuk saat ringkas/loading/error. Label Terkini tidak disembunyikan. Legenda lengkap, riwayat/prakiraan, kecepatan, dan metadata berada di tab Hujan.
- Desktop mulai 900px: grid sidebar 320px atau rail 64px; peta memakai sisa ruang. ResizeObserver menginvalidasi ukuran tanpa animasi dan mempertahankan pusat/zoom peta.
- Toolbar zoom, kembali ke lokasi pilihan, dan pengaturan disatukan. Pada landscape pendek dengan sheet luas, toolbar menempati ruang app bar agar tetap dapat digunakan.
- Pemutar CCTV ringkas berada di tab CCTV. `WeatherCameraSurface` memindahkan host portal yang sama saat mode fokus atau breakpoint berubah sehingga node media tidak dibuat ulang.
- Gerakan sheet memakai transform 240ms; reduced motion 60ms. Detail dan slider mengabaikan gesture drawer. Dialog pencarian mengikuti tinggi dan offset VisualViewport.
- Tidak ada perubahan API, database, dependensi, push, atau deploy publik. Perubahan lokal yang sudah ada dipertahankan.

## Pemeriksaan aktual

- Chrome DevTools MCP, profil Chrome Reza / Profile 1 terkonfirmasi. Pembacaan DOM/style terarah dan simulasi gesture; tanpa CUA, screenshot, snapshot, atau full suite.
- Ukuran 320×667, 390×844, landscape 844×390, 900×650, 1024×768, dan 1440×900 diperiksa. Tidak ada overflow dokumen horizontal; Terkini terlihat; rail berukuran 64px dan sidebar 320px.
- Snap terukur: 128px / 52% / 90%; layar pendek 96px / 90%. Drag handle turun/up berhasil; gesture pada slider dan konten tidak mengubah posisi sheet. Konten dapat bergulir, kontrol waktu tetap di bawah.
- Pilihan peta memperbarui lokasi tanpa memperbesar sheet. Pencarian Sumobito menghasilkan 12 hasil desa; memilih hasil CCTV menutup dialog dan membuka tab CCTV pada half. Tombol peringatan membuka tab Peringatan. ArrowRight berpindah fokus dan pilihan dari Cuaca ke Hujan.
- Dialog pada 320×667 berada di x=16, y=12, lebar=288px. Simulasi viewport pendek 390×480 setelah perbaikan berada di x=16, y=8, tinggi=464px, seluruhnya di layar. Ini bukan bukti keyboard virtual perangkat fisik.
- Preview produksi: perpindahan 390×844 → 900×650 dalam dokumen browser yang sama mempertahankan URL lokasi/frame, frame slider 2, dan kecepatan 2×. Playback tetap aktif ketika panel diminimize. Perpindahan balik mempertahankan node CCTV dan state cuaca. Minimize/reopen sidebar mempertahankan posisi marker terhadap pusat peta (0,0).
- CCTV tidak overflow di panel 294px mobile maupun 287px desktop. Mode fokus dan kembali ringkas mempertahankan node player yang sama.
- Kontrol waktu tetap di koordinat yang sama ketika lapisan hujan dimatikan, dengan Terkini dinonaktifkan. Reduced motion menghasilkan transisi 0,06s. Navigasi mobile terukur 64px dengan lima tujuan.
- Dua build produksi berhasil selama implementasi. Pemeriksaan setelah build pertama menemukan translasi dialog keluar layar; CSS diperbaiki dan integrasi CCTV diselesaikan sebelum build akhir. Build akhir: kompilasi 10,2s, TypeScript 13,3s, exit 0. Tidak menjalankan lint atau suite tes terpisah.
- `git diff --check` pada file scope tidak menemukan masalah whitespace. Console preview produksi tidak mencatat error saat pemeriksaan.

## Preview dan kelanjutan

- Preview produksi lokal: http://127.0.0.1:3013/cuaca — HTTP 200. Dev server yang sudah ada tetap tersedia pada 3012.
- Build akhir terisolasi di `.local/next-weather-native-final`; log `.local/weather-native-build-final.log`. Server preview tersembunyi PID 44484, log `.local/weather-native-preview-final.log`.
- Perubahan otomatis Next.js pada `tsconfig.json` dan `next-env.d.ts` akibat direktori build terisolasi dikembalikan ke isi sebelum build; perubahan pengguna sebelumnya pada tsconfig tetap dipertahankan.
- Belum diuji dengan sentuhan, keyboard virtual, atau safe area pada perangkat fisik. Tidak ada pekerjaan implementasi tersisa; push/deploy menunggu perintah eksplisit terbaru.
- Panduan yang dibaca: responsive, Vercel React, animate dan recipes, Sites/local preview, serta dokumentasi Next.js lokal CSS dan use-client. Tidak perlu mengulang investigasi tersebut.

## Tindak lanjut: feed peringatan dan detail Hujan

- Pengguna melaporkan pesan feed belum diperbarui dan meminta tipografi deskripsi Hujan lebih elegan serta komponen tambahan.
- `lib/weather/server.ts`: bug direproduksi dengan header HTTP Date lama meskipun RSS/CAP valid dan masih berlaku. Pemeriksaan sekarang mengambil respons jaringan tanpa Next Data Cache untuk RSS/CAP; hasil lengkap disimpan 60 detik di memori dengan deduplikasi permintaan paralel. Waktu publikasi feed tetap berasal dari BMKG. Header Date bukan penentu kesehatan feed.
- Gangguan jaringan tetap dilaporkan: data lengkap terakhir dapat ditampilkan sebagai `stale` selama maksimal 10 menit dengan waktu pemeriksaan aslinya; tanpa data layak fungsi gagal dan route mengembalikan unavailable. Data partial/stale memakai cache 15 detik dan respons HTTP `no-store`. Hasil available memakai browser cache 15 detik / edge 30 detik.
- `weather-panels.tsx` dan `weather-alerts.css`: kondisi feed terhubung tanpa peringatan memakai status card dengan waktu pemeriksaan. Data tidak lengkap tidak diberi badge "0 aktif" yang menyesatkan.
- `rain-timeline.tsx`, `rain-timeline.css`, `rain-legend.tsx`: heading 24px, deskripsi utama 13px, deskripsi status 12px dengan line height 1,7. Ditambahkan kartu waktu/interval, segmented control, legenda interaktif tiga kategori, dan dua accordion. Palet, interval sumber, pemutaran, dan arti dBZ tetap dipertahankan.
- Komponen memakai Accordion dan ToggleGroup dari [Radix](https://www.radix-ui.com/primitives/docs/components/accordion) yang sudah terpasang, berlisensi [MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE). Tidak menyalin source demo atau menambah dependensi. Dokumentasi [shadcn Toggle Group](https://ui.shadcn.com/docs/components/toggle-group) dan [Tremor Category Bar](https://www.tremor.so/docs/visualizations/category-bar) dibandingkan sebagai referensi pola; wrapper/komponen kedua library tidak dipasang. Tampilan legenda dibuat sendiri agar mempertahankan palet yang sebenarnya.
- Rujukan feed: [dokumentasi resmi BMKG](https://data.bmkg.go.id/peringatan-dini-cuaca/). RSS dan dua CAP Jawa Timur merespons HTTP 200 saat diagnosis; tidak ada peringatan aktif Jombang pada hasil pemeriksaan tersebut.
- Pemeriksaan terarah `.local/check-bmkg-alerts.mjs` berhasil mereproduksi baseline dan memverifikasi header Date lama/hilang, feed aktif/kosong, TTL cache, deduplikasi, fallback stale beserta timestamp asli, serta kegagalan cold cache/data terlalu lama. Tidak menjalankan full suite atau lint.
- Browser DevTools: pada 320×667 komponen Hujan lebar 294px tidak overflow dan Terkini terlihat; pada 900×650 sidebar 320px / konten 287px juga tidak overflow. Pemilihan kategori Lebat dan kedua accordion berfungsi. Pada preview produksi pilihan Prakiraan/Riwayat berfungsi, API peringatan HTTP 200 `available`, kartu terhubung tampil tanpa pesan error, dan tidak ada error console. Pemeriksaan berbasis DOM/style, tanpa screenshot atau perangkat fisik.
- Satu build produksi tindak lanjut berhasil: kompilasi 11,0s, TypeScript 18,5s, exit 0. `git diff --check` scope bersih. Perubahan otomatis tsconfig/next-env dikembalikan; perubahan pengguna sebelumnya tetap dipertahankan.
- Preview terbaru tetap http://127.0.0.1:3013/cuaca, sekarang memakai `.local/next-weather-alerts`, PID 44132. Log build `.local/weather-alerts-build.log`; log preview `.local/weather-alerts-preview.log`. Ini menggantikan build/PID preview di catatan sebelumnya. Belum push atau deploy publik.
- Panduan tambahan yang sudah dibaca: Komponen, visual-workflow, katalog sources; dokumentasi lokal Next.js fetch, route, unstable_cache (tidak dipakai). Tidak perlu dibaca ulang untuk melanjutkan pekerjaan ini.

## Preview sebelum push

- Pengguna meminta server/build dan memastikan hot reload sebelum meninjau; push dan deploy ditunda sesuai instruksi terbaru.
- Build ulang berhasil di `.local/next-weather-review`: kompilasi 8,3s, TypeScript 13,8s, exit 0. Log `.local/weather-review-build.log`; perubahan otomatis tsconfig/next-env dikembalikan.
- Dev server 3012 direstart, PID parent 34968, log `.local/weather-review-dev.log`; `/cuaca?play=0` HTTP 200.
- Hot reload diverifikasi melalui WebSocket resmi Next.js 16 `/_next/hmr`: perubahan CSS sementara menghasilkan building ? built dengan 0 error. Source CSS dikembalikan persis. Script `.local/check-weather-review-hmr.mjs`. Percobaan awal memakai endpoint lama `/_next/webpack-hmr` timeout; endpoint diperbaiki setelah membaca source Next.js lokal.
- Chrome DevTools MCP mengalami timeout pada verifikasi dokumen; bukti hot reload berasal dari kanal HMR server, bukan pengamatan perubahan visual browser.
- Link pemeriksaan pengguna: http://127.0.0.1:3012/cuaca (dev + hot reload). Preview produksi sebelumnya tetap pada 3013. Belum commit/push/deploy.

## Lokasiku ? GPS cuaca

- Permintaan pengguna: toggle lokasi saat ini dengan ketelitian GPS yang jelas. Riwayat hujan dikonfirmasi langsung dari API: 12 frame lampau, interval 10 menit, sekitar dua jam; tidak menjanjikan frame tepat pada menit yang tidak tersedia.
- `use-current-location.ts`: opt-in saja, watchPosition high accuracy, maximumAge 0, timeout 20 detik. Koordinat/timestamp/radius divalidasi; data lebih tua dari 30 detik ditolak, update tidak boleh mundur timestamp-nya. Radius <=100m dipakai otomatis; radius lebih kasar butuh tombol Gunakan perkiraan. Update GPS tidak mengubah tab, sheet, playback, atau frame hujan.
- GPS dihentikan saat toggle mati, lokasi manual/CCTV/desa dipilih, history browser berubah, halaman tersembunyi, atau komponen unmount. Callback terlambat diabaikan. Data kedaluwarsa ditandai lokasi terakhir; gangguan izin/timeout/tidak tersedia ditampilkan. Lokasi di luar Jombang tidak mengganti titik cuaca.
- `current-location.tsx`/CSS dan workspace: switch Lokasiku di app bar, status dan radius, aksi mencoba ulang/menggunakan perkiraan. Pada layar pendek ketika sheet luas, switch juga tersedia lewat menu tambahan. Lebar 320px memakai ikon berlabel aksesibel; 900px menampilkan label lengkap.
- `wx-map.tsx`: marker biru dan circle memakai radius accuracy perangkat dalam meter; garis putus untuk fix lama. Tidak ada izin analitik/database baru atau perubahan API.
- Rujukan perilaku: https://www.w3.org/TR/geolocation/ dan https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition . Tidak mengklaim radius yang dilaporkan sebagai jaminan akurasi fisik atau peningkatan ketelitian data hujan.
- Verifikasi terarah via Chrome DevTools dengan mock Geolocation pada satu tab lokal; tidak mengakses GPS asli pengguna. Sebelum toggle, 0 watch; sesudah toggle 1 watch dengan opsi yang benar. Radius 2,4km tidak memindahkan titik; radius 12m memindahkan titik dan menampilkan circle. Fix lama 120 detik ditolak; callback sesudah toggle mati diabaikan. Izin ditolak mematikan watch. Timeout menghasilkan aksi coba lagi. Lokasi luar Jombang tidak dipakai. Persetujuan perkiraan 1,8km memindahkan titik dengan label perkiraan; fix 15m memperbaruinya. Fix yang menua setelah 30 detik ditandai terakhir. Pemilihan peta menghentikan GPS; minimize/tab Hujan mempertahankan GPS dan frame. Toggle off menghasilkan 0 watch dan circle hilang.
- DOM/style: 320x667 header/search/toggle/status tidak overflow; 900x650 toggle 103x44px dan header tidak overflow. Landscape pendek memiliki toggle lewat menu tambahan pada sheet expanded. Console tidak mencatat error pada pemeriksaan. Mock dibersihkan, GPS dihentikan, dan tab dinavigasi kembali ke preview normal.
- Tidak menjalankan build produksi/full suite untuk perubahan GPS ini. Next dev mengompilasi perubahan melalui hot reload; git diff --check scope bersih. Ketelitian GPS perangkat fisik belum diverifikasi. Preview terbaru http://127.0.0.1:3012/cuaca; 3013 masih build sebelum GPS. Push/deploy tetap ditunda untuk review pengguna.

## Fokus wilayah Jombang

- Pengguna meminta area luar Jombang sedikit hitam transparan agar fokus pada Jombang.
- `wx-map.tsx`: pane `wxFocus` z-index 450 di atas lapisan hujan; polygon terbalik memakai batas Jombang sebagai lubang dengan fill-rule evenodd. Area luar diberi hitam opacity 0,28; bagian dalam tetap tanpa tint. Garis batas hijau digambar di pane yang sama. Layer tidak menangkap pointer sehingga interaksi peta tetap berjalan.
- Tidak mengubah lokasi, zoom awal, frame hujan, GPS, API, atau database. Source disimpan dan dikirim oleh dev hot reload pada http://127.0.0.1:3012/cuaca.
- `git diff --check` scope bersih. Tidak menjalankan build, tes, pemeriksaan browser/screenshot, atau push/deploy untuk edit visual ini, sesuai aturan proyek.

## Push dan deployment selesai

- Setelah review lokal, pengguna secara eksplisit memerintahkan push dan deploy.
- Commit `b5b8b5991001bc7b9bf111d5ffb73edfeedcc3f8` dipush ke `origin/main`; SHA remote terkonfirmasi sama.
- 21 file scope Cuaca dipublikasikan: panel terpadu, navigasi native khusus Cuaca, detail hujan/legenda/palet/smoothing terkait, cache peringatan, GPS, fokus wilayah, dan checkpoint. Perubahan lokal homepage/brand/catalog/config serta aset lain tidak ikut di-stage.
- Vercel Git integration menyelesaikan deployment https://vercel.com/losta-mastas-projects/pantaujombang/4HskMtJ99ay2LKYR8UN6AGCxr648 . Status GitHub Vercel `success`, deskripsi Deployment has completed.
- Produksi https://pantaujombang.web.id/cuaca HTTP 200. Markup GPS dan navigasi native serta CSS GPS, detail hujan, dan legenda baru terkonfirmasi terlayani.
- Produksi `/api/weather/alerts` HTTP 200, status available, 1 peringatan pada pemeriksaan 2026-11-11T07:36:39.651Z; tanpa pesan error. Jumlah ini mengikuti keadaan feed dan dapat berubah.
- Tidak menjalankan build lokal/tes tambahan atau browser visual untuk publikasi ini; Vercel membangun commit rilis. Tidak ada tindakan Supabase/database.
- Deployment selesai. Catatan bagian ini ditulis lokal setelah commit rilis dan tidak memicu deployment kedua.

## Cuaca fokus pada peta; CCTV dibuka di peta utama

- Pengguna menyetujui penghapusan tab CCTV dan memerintahkan implementasi serta push.
- Workspace kini tiga tab: Cuaca, Hujan, Peringatan. Grid/indikator dan navigasi keyboard menyesuaikan tiga tab.
- Tombol Lihat CCTV sekitar di header panel membuka `/pantau?camera=<id>` untuk kamera terdekat dalam radius 5km, atau `/pantau` jika tidak ada. Query camera yang lama pada URL cuaca tetap dibaca untuk lokasi. Parameter frame, playback, GPS, mask Jombang, navigasi Kamera/Peta utama dipertahankan.
- Pemutar, marker CCTV, pencarian kamera, polling health, dan state favorit/presentation yang khusus halaman Cuaca dihapus. Komponen portal weather-camera-surface yang tidak dipakai dihapus; pemutar CCTV utama tetap tersedia. Pencarian Cuaca hanya desa/kecamatan. Teks aksi peringatan diubah menjadi Lihat wilayah peringatan.
- Pemeriksaan terarah atas keluhan klik: desktop menampilkan tiga tab, 0 marker/panel/player CCTV Cuaca, tombol 44px, End keyboard memilih Peringatan, tidak overflow. Pada 320x667, tombol lebar 294px/tinggi 44px dan hit-test setelah sheet settle berhasil. Klik menuju `/pantau?camera=150`, peta utama terbuka dan detail kamera Simpang RSUD Barat aktif. GPS dan mask Jombang tetap ada. Console tidak mencatat error; git diff --check scope bersih.
- Pemeriksaan hanya DOM/style/interaksi terkait keluhan; tanpa screenshot/full suite/build lokal tambahan. Push akan memicu build Vercel melalui integrasi Git yang sudah ada.

- Rilis penghapusan tab CCTV selesai: commit `67fc7c3934ed5ebd1d81a03e42940eb4ec80b3fb` dipush ke origin/main, SHA remote sama. Vercel success pada https://vercel.com/losta-mastas-projects/pantaujombang/7Cwj7W3BLAckVbzx5CgHS514sMHj .
- Produksi `/cuaca` HTTP 200 dengan judul Cuaca Jombang & Peta Hujan, CSS tombol shortcut baru tersedia, CSS weather-camera-viewer lama sudah tidak terlayani. `/pantau?camera=150` HTTP 200. Tidak menjalankan ulang interaksi browser produksi. Catatan hasil rilis ini ditulis lokal sesudah commit.
