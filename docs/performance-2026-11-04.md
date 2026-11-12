# Audit performa - 4 November 2026

Audit Lighthouse selesai untuk lima halaman/menu publik pada desktop dan mobile. Target Performance 100 dan waktu di bawah satu detik belum tercapai pada seluruh halaman. Hasil ini adalah pengujian produksi lokal, bukan PageSpeed Insights domain live atau data pengguna nyata.

## Perbaikan lanjutan khusus peta

Permintaan lanjutan dibatasi pada peta. Hasil Lighthouse di tabel berikut adalah hasil sebelum perbaikan ini; skor peta sesudah perubahan belum tersedia.

- Trace Chrome DevTools MCP pada produksi lokal, viewport 390 × 844, Slow 4G, CPU 4×, reload dengan cache browser dilewati: LCP sebelum **8.570 ms** (3013), sesudah **4.545 ms** (3018), turun sekitar **47%**. CLS kedua sampel ditampilkan 0,00. Ini sampel diagnostik lintas build/origin dengan cache server tile hangat, bukan skor Lighthouse, data lapangan, atau median beberapa pengukuran.
- Peta awal dirender dari tile dan koordinat yang sama sebelum hydration; sumber gambar hanya aktif untuk tile yang terlihat di mobile. Leaflet kemudian menyediakan kontrol dan marker. Pemutar/detail kamera dimuat saat diperlukan; 76 baris tersembunyi tidak dirender pada mode peta mobile. Cluster ditambahkan sekaligus, dan pemeriksaan health memprioritaskan kamera dalam viewport setelah tile awal selesai.
- Endpoint khusus `/api/map-tiles/[z]/[x]/[y]` mengirim WebP, mengidentifikasi aplikasi kepada OSM, mengikuti umur cache sumber, membatasi cache memori 256 tile, dan mengalihkan ke tile asli jika optimasi gagal. Sampel tile 12/3324/2133: PNG **28.380 byte**, WebP **16.664 byte** (turun 41%). `sharp` yang sudah dipakai Next ditambahkan sebagai dependensi langsung versi 0.35.5. URL tile kustom tetap didukung.
- Build produksi akhir berhasil, termasuk TypeScript. Error tipe `Uint8Array` pada respons tile ditemukan dan diperbaiki. GET tile valid menghasilkan 200/image-webp dengan Cache-Control; tiga koordinat/path tidak valid menghasilkan 404.
- Pemeriksaan DOM terarah: peta mobile menampilkan delapan tile, tanpa baris kamera tersembunyi atau overflow; marker Kodim Selatan membuka detail dan memfokuskan judul; tutup detail, pindah ke 76 baris daftar, dan kembali ke peta bekerja. Peta desktop memuat 24 tile dan 76 baris tanpa overflow. Console tidak mencatat error pada pemeriksaan akhir. Tidak ada screenshot, snapshot DOM, full suite, atau audit ulang halaman lain.
- Runner Lighthouse tidak dapat menyambung ke WebSocket Chrome yang ada (handshake timeout). MCP tetap terhubung dan digunakan untuk trace; tool Lighthouse MCP tidak mendukung kategori Performance. Karena itu tidak ada klaim skor pengganti angka 66.
- Bukti ringkas: `.local/map-mobile-result.json`; build: `.local/map-final-build.log`; kandidat produksi lokal: `http://127.0.0.1:3018/pantau`, build `.local/next-map-final`. Emulasi dikembalikan ke default. Server percobaan 3015–3017 dihentikan; server awal 3012/3013 dipertahankan. Perubahan konfigurasi tipe sementara dibersihkan. Belum commit, push, atau deploy.

## Hasil Lighthouse sebelum perbaikan peta

| Halaman | Desktop | Mobile | LCP desktop | LCP mobile | TBT desktop | TBT mobile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Beranda | 100 | 96 | 0,37 dtk | 1,37 dtk | 0 ms | 232 ms |
| Peta * | 89 | 66 | 1,68 dtk | 7,96 dtk | 112 ms | 397 ms |
| Daftar kamera | 96 | 80 | 1,37 dtk | 4,31 dtk | 47 ms | 256 ms |
| Favorit | 99 | 86 | 1,00 dtk | 4,02 dtk | 0 ms | 136 ms |
| Privasi | 100 | 100 | 0,29 dtk | 1,06 dtk | 0 ms | 18 ms |

* Kedua audit peta mencapai batas tunggu 90 detik dan Lighthouse memperingatkan bahwa hasil dapat tidak lengkap. Skornya tidak dianggap pengukuran bersih. Audit daftar/favorit terbaru dan beranda/privasi tidak memiliki peringatan ini. Tidak ada runtime error Lighthouse pada sepuluh hasil terbaru.

## Kondisi pengukuran

- Lighthouse 13.6.0, hanya kategori Performance, satu navigasi per halaman/perangkat, throttling simulasi standar desktop/mobile. Cache browser dinonaktifkan; storage dipertahankan; browser Chrome Reza / Profile 1.
- Beranda dan privasi diukur pada build `.local/next-speed-resume` melalui `http://127.0.0.1:3013`. Setelah perubahan yang hanya mengenai penjelajah, peta/daftar/favorit diukur ulang pada build `.local/next-speed-refined` melalui `http://127.0.0.1:3014`. Tidak ada sesi atau cookie yang disalin antar-origin; halaman publik anonim dan favorit kosong.
- Batas tunggu awal 45 detik, audit ulang penjelajah 90 detik. Server/image cache, sumber kamera, tile peta, dan aktivitas ekstensi browser tidak diisolasi. Perbandingan bersifat diagnostik, bukan bukti perubahan kausal terkontrol atau median/p95.
- Sepuluh audit awal dan enam audit ulang pada halaman yang berubah tersimpan. Dua percobaan awal `NO_FCP` tidak digunakan sebagai skor; audit diulang setelah tab difokuskan. Tidak ada screenshot/snapshot halaman manual.
- JSON hasil terpilih: `.local/speed-final-summary.json`. Beranda/privasi: `.local/final-*-lighthouse.json`; penjelajah terbaru: `.local/refined-*-lighthouse.json`. Laporan lengkap tetap lokal dan diabaikan Git.

## Perubahan yang diterapkan

- Thumbnail menggunakan `next/image`, kualitas 60, dan `sizes` sesuai baris/galeri/kartu beranda. Fallback foto area, ilustrasi, dan label arsip dipertahankan. Audit awal melaporkan sekitar 1,2 MB potensi penghematan gambar penjelajah; hasil baru tidak lagi mengirim file arsip asli untuk semua thumbnail kecil.
- Pembaruan health menggunakan transisi React; formatter tanggal arsip digunakan ulang.
- Baris dan kartu kamera dipisahkan menjadi komponen `memo` dengan callback favorit stabil. Pembaruan beberapa status tidak lagi memerlukan render ulang seluruh isi setiap kartu yang tidak berubah.
- Ikon, tooltip, dan cluster peta diperbarui ketika status atau pilihan marker berubah, bukan setiap kali ada pembaruan health kamera lain.
- Build produksi setelah perubahan berhasil, termasuk TypeScript bawaan build. Tambahan konfigurasi tipe hasil build audit sementara dibersihkan.

Sampel daftar mobile berubah dari skor 60 / TBT 1015 ms menjadi 80 / 256 ms. Desktop daftar berubah 93 / 159 ms menjadi 96 / 47 ms. Peta mobile berubah 65 / 484 ms menjadi 66 / 397 ms, tetapi LCP berfluktuasi dan kedua sampel mobile memuat peringatan. Perbedaan kondisi di atas membatasi atribusi peningkatan.

## Pemeriksaan fungsi yang benar-benar dilakukan

- Pemeriksaan DOM terarah melalui Chrome DevTools MCP, desktop 1280 x 900 dan mobile 390 x 844, tanpa CUA. Peta, daftar, favorit dan dialog Tentang berfungsi; dialog berhasil ditutup; daftar menampilkan 76 kartu. Tidak ada overflow horizontal pada ukuran yang diperiksa.
- Seluruh 13 thumbnail Alun-alun berhasil dimuat: 3 foto arsip kamera dan 10 foto area berlabel. Gambar galeri terkait diminta secara eksplisit untuk memeriksa lazy loading.
- Empat kamera mendapat status tidak tersedia dari respons health asli. Sampel daftar dan galeri menampilkan teks merah `rgb(168, 59, 66)` dan label `Tidak tersedia`. Tidak ada respons health palsu. Status sumber bersifat sementara; penanda peta merah tidak teramati pada sampel tersebut.
- Beranda mobile menerima dua frame live; kartu di luar area aktif mempertahankan foto sampul valid. Pada desktop ketiga kartu memiliki frame atau foto sampul. Tidak ditemukan overlay pembuka yang menghalangi halaman. Privasi diperiksa pada kedua ukuran, dengan satu dock, judul, dan tautan kembali; tidak ada form yang dikirim atau izin lokasi diubah.
- Setelah ekstraksi komponen, pemeriksaan terarah pada origin audit terpisah 3014 memastikan tambah/hapus favorit sinkron antara daftar dan galeri, keadaan favorit dikembalikan, serta pemilihan dan penutupan kamera tetap bekerja. Daftar dan galeri masing-masing 76 item, tanpa overflow.
- Pembacaan console khusus error pada penjelajah tidak menemukan pesan error. Pemeriksaan sebelumnya mencatat peringatan preload CSS; ini tidak dinyatakan sebagai console tanpa peringatan.
- Enam GET sebelumnya (beranda, peta, daftar, favorit, privasi, loading) menghasilkan HTTP 200 dengan HTML lokal 5-109 ms. Itu bukan waktu seluruh halaman/data siap dipakai. Bukti: `.local/speed-resume-http.json`, `.local/speed-resume-ui.json`, `.local/speed-refined-ui.json`.

## Batas hasil dan status pekerjaan

Target 100 dan di bawah satu detik belum terpenuhi untuk seluruh halaman. Beranda desktop memiliki LCP 0,37 detik; mobile 1,37 detik. Peta mobile dan perubahan konten setelah hydration pada penjelajah masih membutuhkan pekerjaan lanjutan jika target itu diteruskan. Audit awal mengidentifikasi tile OpenStreetMap sebagai elemen LCP; penyebab setiap peringatan timeout belum diisolasi. Aktivitas ekstensi juga muncul pada audit. Tidak ada jaminan waktu yang sama untuk seluruh pengguna atau koneksi.

Sambungan Lighthouse kini berhasil melalui WebSocket IPv4 eksplisit. Penilaian persetujuan otomatis sempat menolak perintah stop/restart server 3013; tidak ada proses yang dihentikan oleh panggilan yang ditolak. Audit dilanjutkan dengan server terpisah 3014. Server 3013 dan development 3012 dipertahankan. Emulasi tab audit dikembalikan ke default setelah pengukuran.

Semua perubahan masih lokal. Tidak ada commit, push, deployment, audit admin/auth, lint terpisah, unit/full suite, E2E, sertifikasi aksesibilitas, atau pengujian perangkat fisik. Tidak ada klaim skor SEO/Accessibility/Best Practices.
