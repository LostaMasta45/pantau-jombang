# Cuaca Jombang — checkpoint implementasi lokal

Diperbarui 11 November 2026. Catatan ini mengikuti source lokal saat ini.

## Thumbnail setara, legenda dan pemutaran hujan — 11 November 2026

- Homepage: kolom thumbnail berubah dari 1.25fr/1fr/1fr menjadi tiga kolom sama lebar. Foto tidak menyusut sebagai flex item. Pemeriksaan hasil build pada desktop 1920px mengukur ketiga kartu sekitar 453.33 × 495px dan foto 437.33 × 328px (selisih subpixel pembagian grid).
- `lib/weather/rain-palette.ts` menyatukan palet Viper HD (ID 10), versi URL cache, dan zoom native 12. Proxy meminta PNG 512px dengan smoothing sumber `1_0`, menggantikan 256px, zoom 8 dan `0_0`. Tile dan legenda memakai palet yang sama; parameter rendering diberi versi query agar cache lama tidak tercampur. Tidak menambah detail meteorologi di luar resolusi sumber.
- Legenda gradasi berada di panel waktu, bukan overlay tambahan. Biru/hijau ringan, kuning/jingga sedang, merah/ungu lebih kuat; detail lima kelas dan skala dBZ bisa dibuka. Ini panduan intensitas relatif, bukan peluang atau pengukuran mm/jam di titik kamera. `interpretationEnabled` tetap false untuk interpretasi titik.
- Slider bergerak kontinu sambil memilih frame sumber terdekat, dengan debounce 100ms, commit saat dilepas, satu frame per panah keyboard, label waktu WIB/selisih menit, penanda frame terkini, pemilih riwayat/prakiraan dan kecepatan 0.5×/1×/2×. Pemutaran tetap menunggu frame siap dan mempertahankan interval asli sumber. Lapisan sebelumnya dipertahankan saat seek agar fade 360ms (100ms pada reduced motion) tidak berkedip. Preload dibatasi pada frame sekitar pilihan.
- Panduan sumber: [format tile dan smoothing LibreWXR](https://github.com/JoshuaKimsey/LibreWXR/blob/main/docs/web-integration-guide.md), [tabel warna resminya](https://github.com/JoshuaKimsey/LibreWXR/blob/main/src/librewxr/colors/color_table.csv), serta [referensi UX/skala radar WOFI Juanda](https://stamet-juanda.bmkg.go.id/radar/index.html). Data peta tetap LibreWXR, bukan feed radar BMKG. Panduan React, Responsive, Animate dan Animation Performance yang sudah dibaca dipakai kembali; panduan Route Handlers Next.js terpasang dibaca.
- Build final `.local/next-weather-upgrade-v2` exit 0, termasuk TypeScript. Hasil build berjalan di http://127.0.0.1:3013/ dengan PID 30616. Log `.local/weather-upgrade-build-v2.log` dan `.local/weather-upgrade-server-v2.log`; perubahan konfigurasi otomatis build dipulihkan dengan mempertahankan konfigurasi lokal sebelumnya.
- Pemeriksaan Chrome DevTools terarah: lebar kartu desktop setara; mobile 390 × 844 tidak overflow, legenda di dalam panel, dan area 156px di antara kontrol atas/panel tetap terlihat. Tile proxy 512px termuat. Slider mempertahankan nilai fraksional 5.35 saat drag lalu memilih frame 5; panah memilih satu frame; lima arti warna tersedia; pemutaran 2× maju dari frame 0 ke 1. Label WIB ganda yang ditemukan saat pemeriksaan diperbaiki, build diulang, lalu label dan pemutaran diverifikasi. Emulasi dipulihkan. Ini pemeriksaan DOM/style dan interaksi sintetis, bukan screenshot atau benchmark ponsel fisik.
- Sumber sempat gagal pada permintaan awal, lalu endpoint 200/available dan tombol Coba lagi memulihkan tampilan; tidak menyamarkan kegagalan sumber sebagai kondisi kering. Tidak menjalankan full suite, push atau deploy publik.

## Hasil dan keputusan

- `/cuaca` menjadi workspace peta layar penuh: estimasi hujan LibreWXR, prakiraan per jam Open-Meteo berdasarkan koordinat, peringatan resmi CAP BMKG, serta maksimal tiga CCTV dalam radius 5 km (jarak garis lurus). Sumber prakiraan, estimasi hujan, dan peringatan diberi label masing-masing.
- Desktop memakai panel mengambang. Seluler memakai Base UI Drawer dengan posisi ringkas `176px`, menengah `0.52`, dan luas `0.9`. Tab Cuaca, CCTV, dan Peringatan berbagi panel tanpa melepas peta Leaflet.
- Kamera tanpa koordinat pasti tidak diberi lokasi rekaan. Desa kamera tidak dipasangkan otomatis berdasarkan centroid atau kemiripan nama. Katalog 21 kecamatan/306 desa dan batas kabupaten berasal dari `cahyadsn/wilayah` berlisensi MIT, arsip Kemendagri 2022. Sumber, waktu impor, dan SHA-256 ada di `data/weather/jombang.json`; lisensi disimpan bersama data.
- Pemutar CCTV memakai komponen yang sama, dengan key mengikuti ID kamera. Favorit menggunakan penyimpanan browser yang sudah ada.
- Tautan mempertahankan `lat`, `lng`, kamera/desa bila dipilih, `radar=0` ketika lapisan dimatikan, dan `play`. Saat dijeda, `frame` menyimpan pilihan frame; selama pemutaran parameter itu dihapus.
- Tidak ada perubahan Supabase, push, atau deployment pada kelanjutan ini.

## Pemutaran estimasi hujan

- Gambar lama dipertahankan sampai tile pengganti selesai dimuat tanpa error. Frame gagal dilewati selama pemutaran; jika tidak ada pengganti, pemutaran berhenti dan menampilkan pilihan coba lagi.
- Jeda antarframe 1.200 ms setelah frame siap, dalam kelompok yang sama (`past` atau `forecast`). Preload dibatasi pada frame sekitar; layer lain dibuang kecuali gambar yang masih ditampilkan.
- Autoplay awal menghormati reduced motion, Save-Data, dan `play=0`. Tombol Putar tetap dapat digunakan ketika reduced motion aktif. Perubahan preferensi menjadi reduced motion menjeda pemutaran.
- Pergantian frame berhenti ketika tab browser tersembunyi atau lapisan dimatikan. Polling data juga berhenti saat tab tersembunyi.
- LibreWXR ditampilkan sebagai estimasi satelit/model, bukan radar resmi BMKG. Warna tile dipertahankan; area kosong tidak disimpulkan kering. `interpretationEnabled` tetap `false`, tanpa klasifikasi hujan otomatis per kamera. Data >15 menit ditandai terlambat; lapisan dinonaktifkan untuk data >30 menit.

## Kelanjutan detail hujan — 5 November 2026

- Melanjutkan perubahan lokal status gambar hujan di `rain-timeline.tsx`, `rain-map-coverage.ts`, `wx-map.tsx`, `weather-workspace.tsx`, `types.ts`, dan `workspace.css`. Tidak membatalkan perubahan lokal lain.
- Disclosure “Detail hujan” memuat waktu pilihan dan gambar yang benar-benar tampil, jenis riwayat/prakiraan, jarak antarframe, pembaruan sumber, waktu pengambilan, dan atribusi. Gambar lama diberi keterangan ketika penggantinya belum siap. Interval dihitung dalam kelompok riwayat/prakiraan yang sama.
- Status menggambarkan gambar pada viewport peta; tidak menyimpulkan intensitas, jumlah hujan, atau keadaan tepat di lokasi pilihan. Katalog kosong/nonaktif mendapat pesan dan tombol coba lagi, bukan loading tanpa akhir. Konten detail dapat digulir dengan batas tinggi untuk desktop/HP.
- Ditemukan celah pembacaan gambar transparan: tile yang baru menutup sebagian viewport bisa dianggap kosong. Kini status kosong membutuhkan cakupan penuh; tile tumpang tindih tidak bisa menutupi celah cakupan. Placeholder di luar jangkauan, pembacaan canvas gagal, dan tile yang belum siap tetap dibedakan. Pemutaran menunggu pembacaan frame aktif selesai sebelum memulai jeda antarframe.
- Pemeriksaan aktual: harness Node dengan TypeScript transpilation dan React static rendering, 10 kasus cakupan serta 2 kasus timeline berhasil. Mencakup celah/tumpang tindih tile, warna di luar viewport, loading, placeholder, canvas gagal, pemisahan waktu gambar lama/pilihan, interval kelompok, serta katalog nonaktif. Ini pemeriksaan logika terarah untuk error yang ditemukan, bukan typecheck atau pengujian browser.
- Tidak menjalankan build, lint, full suite, screenshot, atau browser pada kelanjutan ini. Layout/gesture perangkat nyata belum diverifikasi. Tidak commit, push, deploy, atau mengubah database.
- Panduan dibaca pada kelanjutan ini: React Vercel, responsive beserta pola responsif, dan Next.js lokal `use-client.md`. Tidak menggunakan agen tambahan.

## Kontrak API dan sumber

- `GET /api/weather/forecast?lat=...&lng=...`: Open-Meteo Best Match, kondisi terkini dan hingga 72 slot per jam. Koordinat harus di Kabupaten Jombang. Posisi grid sumber dipisahkan dari titik pilihan.
- `GET /api/weather/forecast?adm4=...`: prakiraan BMKG untuk kode desa dalam katalog Jombang. Respons lokasi dipakai untuk mengarahkan peta ke desa pilihan.
- `GET /api/weather/alerts`: feed Jawa Timur dan maksimal delapan detail CAP resmi BMKG. XML divalidasi; DTD/ENTITY ditolak. URL detail dibatasi ke sumber resmi. Cakupan memakai poligon; fallback teks harus menyebut Kabupaten Jombang. Kegagalan sebagian tidak dianggap daftar lengkap.
- `GET /api/weather/radar`: katalog dari `https://api.librewxr.net/public/weather-maps.json`, maksimal 12 frame riwayat dan enam prakiraan pendek. Host, path, dan timestamp divalidasi.
- `GET /api/weather/radar/frame/[id]`: metadata frame katalog atau 404. Route lanjutan `/[z]/[x]/[y]` mem-proxy PNG untuk frame katalog, zoom native 5–8, dan indeks tile valid; tile di luar kotak batas Jombang mendapat PNG transparan tanpa fetch upstream. Ukuran, format, dan signature PNG sumber diperiksa.
- Input prakiraan tidak valid mendapat 400; kegagalan sumber mendapat 503 tanpa cache respons. Metadata memisahkan waktu pengambilan dan waktu sumber. Seluruh waktu UI menggunakan Asia/Jakarta.
- Cache sumber: prakiraan koordinat 900 detik, prakiraan desa 1.800 detik, CAP/katalog hujan 60 detik, tile 600 detik. Cache klien dibatasi 64 entri dan request aktif dideduplikasi. Memori proses bukan penyimpanan bersama yang persisten.
- Sumber pada kode: `https://open-meteo.com/`, `https://librewxr.net/`, `https://data.bmkg.go.id/prakiraan-cuaca/`, dan `https://data.bmkg.go.id/peringatan-dini-cuaca/`. Atribusi hujan: LibreWXR / NOAA / Open-Meteo; peta dasar: OpenStreetMap.
- Tidak ada integrasi endpoint radar internal Juanda, cookie Chrome, iframe, atau scraping radar BMKG terjadwal. Aktivasi radar resmi tetap membutuhkan akses dan kontrak sumber yang sesuai.

## Pemeriksaan aktual

- Laporan sesi sebelumnya dari pengguna: frame berhasil berpindah 08.10 ke 08.20 WIB dengan tile termuat; frame gagal dilewati dan gambar terakhir dipertahankan; pemutaran manual tersedia saat reduced motion aktif. Perpindahan frame itu tidak diulang pada kelanjutan ini.
- Kelanjutan 5 November: Chrome DevTools MCP pada tab lokal yang sudah ada, tanpa screenshot/snapshot. Pada viewport desktop 1.078 × 758, ketiga tab memilih panel sesuai, tersedia tiga kartu CCTV, peta dipertahankan, dan tidak ada overflow horizontal.
- Emulasi seluler 390 × 844 dengan reduced motion: panel ringkas `top=564`; perpindahan ke ketiga tab membuka posisi menengah `top=432`. Panel sesuai pilihan, peta tetap elemen yang sama, dan tidak ada overflow horizontal. Tab CCTV berisi tiga kartu.
- Kontainer konten menengah: `clientHeight=139`; `scrollHeight` Cuaca 610, CCTV 698, Peringatan 247, dengan scroll vertikal internal. Tombol grip memperluas panel ke `top=207`, `clientHeight=364`, lalu merangkum ke `top=564` tanpa melepas peta. Gesture drag tidak diperiksa.
- Riwayat awal: importer memvalidasi 21 kecamatan, 306 desa, 154 vertex batas. TypeScript pernah diperiksa untuk memperbaiki props pemutar, tetapi hasil itu mendahului pengembangan workspace saat ini.
- Kelanjutan ini tidak menjalankan build, typecheck, lint, full suite, atau pemeriksaan visual. Tidak ada perubahan kode aplikasi yang diperlukan dari pemeriksaan panel tersebut.

## Panduan dan titik lanjut

- Sudah dibaca pada implementasi sebelumnya: skill React Vercel/responsive dan panduan lokal Next.js fetch, route handlers, serta `unstable_cache`. Kelanjutan ini membaca skill React Vercel dan panduan lokal Next.js `use-client`. Skill animate sempat dibaca, tetapi tidak diterapkan karena tidak ada pekerjaan animasi baru.
- Source utama: `components/weather/weather-workspace.tsx` (state/tab/playback), `weather-sheet.tsx` (Drawer), `wx-map.tsx` (layer), `rain-timeline.tsx` (kontrol), `lib/weather/providers.ts` (provider), dan `app/cuaca/workspace.css` (layout).
- Pemeriksaan panel dari cuplikan sesi sebelumnya selesai, tanpa error baru pada pemeriksaan terarah tersebut. Push/deploy menunggu perintah eksplisit terbaru pengguna.

## Kelanjutan logo dan preview motion — 5 November

- Header Cuaca tetap menggunakan `BrandLogo size="compact" noTagline`, sama dengan `/pantau`. Selector `.wx-brand>span` sebelumnya mengubah layout pembungkus logo dan menyembunyikannya di seluler; kini styling tersebut dibatasi ke `.wx-brand-caption`.
- Empat konsep loading cuaca ditambahkan ke galeri yang sudah ada, `/loading#ide-cuaca`: Langit berganti, Rintik di kota (siluet Ringin Contong), Peta yang bernapas, dan Jejak angin. Motion/Framer Motion menggerakkan transform/opacity SVG; loop di luar viewport dihentikan. Galeri kini berisi 12 konsep.
- Preview cuaca memakai gerakan penuh otomatis sesuai permintaan pengguna, termasuk saat OS reduced motion aktif. Tersedia gerak ringan, jeda/putar, replay, dan layar penuh. Pengaturan autoplay dan reduced motion pada halaman cuaca utama tetap terpisah. Konsep belum menggantikan loading aktif; menunggu pilihan pengguna.
- Build produksi terbaru berhasil, termasuk TypeScript; server lokal port 3012 dimulai ulang memakai `npm run start`.
- Pemeriksaan terarah Chrome DevTools: logo Cuaca pada 390 × 844 terlihat dengan lebar 84px, tanpa padding/border tambahan, dan halaman tanpa overflow horizontal. Aset warna/putih sama dengan `/pantau`; logo desktop `/pantau` terukur 96px.
- DOM/style preview: empat konsep terpasang, transform berubah otomatis, tombol jeda menghentikan perubahan, dialog layar penuh membuka konsep yang dipilih. Tidak ada overflow horizontal pada desktop 1.078px dan emulasi seluler 390px. Tidak mengambil screenshot; kualitas visual akhir belum dinilai pengguna. Galeri dibuka untuk review. Skill motion/animate dan responsive dibaca; tidak ada push/deploy.

### Model 1 — kombinasi langit dan kota

- Pengguna memilih elemen awan/matahari dari model 1, meminta kota di bawahnya dan Ringin Contong dalam konstruksi garis. `SkyArt` kini menggabungkan kota berupa outline, pepohonan, dan Ringin Contong berupa tangki lebar, kolom terbuka, gelang horizontal, serta garis bantu konstruksi. Acuan visual: foto lokal `public/photos/ringin-contong.jpg`, sudah dilihat. Landmark berupa SVG garis, tanpa model 3D atau gambar raster baru.
- Matahari, awan, rintik di sisi menara, dan riak tetap berulang otomatis. Model 1 berlabel `SKY & CITY / V.02`, judul “Langit dan sudut kota.” Model 2–4 tetap tersedia; loading aktif belum diganti.
- Build produksi ulang berhasil termasuk TypeScript; server produksi lokal dimulai ulang. Preview `/loading#concept-sky` dibuka dengan dialog layar penuh. Pembacaan DOM memastikan komposisi baru, elemen kota/landmark, dan tower `fill="none"`; tanpa screenshot atau pengujian tambahan.

### Diterapkan pada halaman Cuaca dengan indikator 1–100

- Pengguna menyetujui model 1 dan meminta tulisan merah/hijau serta indikator 1–100. Artwork dipisahkan ke `components/weather/weather-loading-art.tsx` agar galeri dan loading asli memakai SVG yang sama. Judul “Langit dan sudut kota.” memakai hijau `--primary` dan merah `--theme-secondary`.
- `weather-entry.tsx`/CSS menjadi loading pintu masuk `/cuaca`, termasuk fallback route. Overlay lama di dalam peta diganti overlay tingkat halaman; konten di bawahnya memakai `inert` selama loading. Tombol “Buka cuaca sekarang” dapat melewati loading; fokus dikembalikan ke pencarian lokasi bila tombol loading sedang fokus saat overlay dilepas. Reduced motion perangkat dihormati pada halaman asli; gerakan penuh galeri tetap menjadi pilihan preview terpisah.
- Indikator dimulai dari 1; bobot kesiapan: hidrasi 9, peta 41, prakiraan 25, peringatan 15, katalog hujan 9. Peta melaporkan progres dari inisialisasi serta tile yang selesai/gagal. Angka monoton dan dibatasi 1–100, bukan persentase byte unduhan. Data gagal tetap dianggap sudah selesai diperiksa, dengan pesan sumber di halaman. Batas tunggu 10 detik membuka halaman dengan pesan sebagian data masih menyusul. Pada penyelesaian, 100 ditampilkan 300 ms sebelum fade 160 ms.
- Build produksi berhasil termasuk TypeScript; `npm run start` dimulai ulang di port 3012. Respons `/cuaca` HTTP 200 menyertakan artwork dan progressbar baru. Pemeriksaan browser terarah merekam nilai `[1,9,42,51,100]`, landmark tampil, tombol lewati tersedia, judul hijau `rgb(20,95,76)` dan merah `rgb(168,59,66)`, lalu overlay dilepas, peta terpasang, dan `inert=false`. Tidak ada overflow pada viewport desktop 1.078px. Tidak menjalankan full suite atau screenshot; perilaku timeout/skip tidak disimulasikan pada pemeriksaan tersebut.
