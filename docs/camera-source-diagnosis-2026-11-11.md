# Kamera gagal dibuka: pemeriksaan sumber dan perbaikan aplikasi

## Sinkronisasi lokasi Kominfo v2, 14 Desember 2026

Pembaruan lokal setelah rilis VPS `b703ee9`. Sumber resmi memuat 65 lokasi dan 63 monitor unik. Katalog sebelumnya berisi 76 ID. Sebanyak 13 ID monitor tidak lagi tercantum, yaitu 99, 105, 124–132, 178 dan 179. Data historis tetap tersedia di `data/cameras.json`. Ketiadaan entri publik tidak membuktikan kamera fisik rusak.

- `npm run catalog:sync` membaca daftar publik, mencocokkan ID monitor pada kartu, dan menulis metadata lokasi ke `data/kominfo-v2.json`. Katalog aktif berasal dari berkas itu saat aplikasi dibangun. Sinkronisasi ini terpisah dari pemantauan video setiap menit.
- Sentra Wisata Kuliner 1 dan 6 berbagi monitor 98. Kuliner 2 dan 3 berbagi monitor 100. Kunci tautan lokal masing-masing 98, 15, 99 dan 100. Lokasi dan favorit tetap terpisah. Worker, foto dan video menggunakan nomor monitor. ID 99 sebagai tautan lama Kuliner 2 sekarang mengarah ke tayangan monitor 100.
- Empat lokasi Alun-alun di sumber adalah 120, 121, 122 dan 123. Nomor 120, 122, 123 menghasilkan frame yang berubah. Nomor 121 mengirim placeholder dan sempat timeout walaupun kolom status situs resmi bertuliskan online.
- Pemeriksaan langsung 63 monitor mendapat 50 tayangan dengan setidaknya satu JPEG valid dan 28 dengan perubahan piksel. Pemeriksaan ulang melalui relay VPS terhadap 35 hasil yang belum jelas, termasuk pengulangan untuk 114 dan 175, menghasilkan total gabungan 61 monitor dengan gambar berubah. Sampel sesaat ini tidak menjamin semua tayangan selalu aktif.
- Kodim Selatan (175) mengirim satu gambar hitam seragam RGB(1,1,1) berulang. Dua JPEG live dan satu foto dari Kominfo cocok dengan hasil VPS. Filter lokal menolak hash spesifik itu di `lib/upstream-core.ts`. Tiga sampel dari setiap monitor 120, 122 dan 123 tetap lolos. Jumlah setelah deduplikasi adalah 61 monitor bergerak untuk 63 lokasi, ditambah dua lokasi bermasalah.
- Verifikasi lokal melalui pencocokan seluruh lokasi, API lokal, Chrome Profile 1 dengan agent-browser, empat tes terarah untuk perubahan gambar, dan pemeriksaan TypeScript terarah. Status koneksi hijau dan peringatan kesegaran tampil terpisah. Saat memakai status VPS versi sebelumnya, hasil untuk 175 masih bisa tertulis tersambung sampai worker diperbarui dan selesai memeriksa ulang.

## Pembaruan 14 Desember 2026

Temuan November di bawah adalah riwayat. Endpoint sesi publik v1 kini mengembalikan 403, termasuk dari halaman v1 di Chrome. Sebelum perbaikan lokal, produksi mengembalikan 503 untuk ID 134, 122, dan 151. Halaman v2 menampilkan 65 kartu dengan 63 ID monitor unik. Sebanyak 13 dari 76 ID lokal tidak tercantum saat pemeriksaan.

Perubahan lokal menggunakan sesi publik v2, validasi alamat media, dan relay MJPEG dengan verifikasi JPEG sebelum frame pertama dikirim. Lihat `lib/upstream-core.ts`, `lib/mjpeg.ts`, `app/api/{playback,live,stream}`, `lib/playback.ts`, serta `components/baru/use-camera-frames.ts`. Pemutar utama dan beranda menampilkan foto berkala saat menunggu video dan beralih kembali saat frame live diterima. ID lama tetap ada di katalog lokal untuk menjaga riwayat dan tautan. Contoh ID 179 menghasilkan 404 MONITOR_MISSING.

Pengujian lokal di port 3012 memakai Chrome Profile 1, agent-browser dan pengukuran perubahan piksel canvas. Pratinjau 134, 122, 151 pernah LIVE bersamaan dengan 3, 4, 11 gambar berbeda selama 8,65 detik. Sempat ada timeout dari sumber dan foto cadangan. Setelah penyesuaian pemuatan pemutar, klik beranda ke 134 mencapai LIVE dalam 7,6 detik, lalu pindah ke 139 dalam 3,8 detik dan 138 dalam 6,2 detik. Sampel 139 menghasilkan 7 gambar berbeda dalam 5,15 detik. Ini sampel sesaat di dev server. Belum ada audit live seluruh katalog maupun verifikasi deployment.

Panduan yang dibaca meliputi skill agent-browser, panduan CLI core dan Next.js Route Handlers lokal. Pemeriksaan TypeScript terarah pada sembilan file sebelum penyesuaian terakhir tidak menemukan error. Perubahan terakhir diperiksa melalui alur beranda ke pemutar di Chrome dan git diff --check. Tidak ada push atau deployment. Pemakaian bandwidth server perlu diperhitungkan karena video sekarang melewati relay.

## Kesimpulan

Ringin Contong (170) memang gagal pada sumber CCTV resmi. Pemeriksaan live langsung pada 11 November 2026 menerima HTTP 200/multipart, tetapi frame JPEG-nya adalah kartu error ZoneMinder yang sudah dikenali, bukan gambar kamera. Aplikasi lokal yang diperbaiki mengembalikan 503 tanpa alamat tayangan dan menjelaskan bahwa kamera sumber belum mengirim gambar.

Ada juga masalah pada aplikasi: salah satu varian JPEG error sumber belum dikenali; endpoint playback sebelumnya hanya memperoleh sesi tanpa memeriksa kamera; retry snapshot setelah 401/403 masih menggunakan token lama; dan pemutar yang gagal tidak pulih otomatis. Masalah tersebut diperbaiki tanpa mengubah pengecualian atau verifikasi TLS.

## Hasil pemeriksaan langsung

- Audit 76 kamera pada 10 November: 60 memberikan gambar adegan, 5 memberikan JPEG placeholder/error yang dikenali, dan 11 permintaan langsung timeout. Angka ini mencatat satu sesi pemeriksaan, bukan status permanen kamera.
- Placeholder/error: 125, 173, 174, 175, 176. Timeout: 121, 124, 127, 128, 129, 170, 171, 172, 177, 178, 179.
- Bank Jatim Selatan (177) pada pemeriksaan tambahan memberikan JPEG bertuliskan `Unable to send image`. Variannya memiliki hash publik `93b32084a341869c6cf796865995e81569b68fc01656e0ebe814f4196de1f011`, yang sekarang ditolak seperti placeholder lainnya.
- Ringin Contong juga diuji lewat endpoint live secara terpisah pada 10 dan 11 November. Keduanya memberikan frame error yang sama (`f5e0f1d9b1d5b3c83d1a6de1fb9e317534484eb28e613c849ebc19cb6c50f8e2`). Ini bukti kegagalan dari sumber langsung, bukan hanya pesan gagal aplikasi.
- Keplak Sari Barat (134) di produksi sempat berstatus unavailable, padahal foto dan stream langsungnya masih tersedia. Tombol retry berhasil memulihkannya. Ini mendukung perlunya pemulihan koneksi sementara, bukan menganggap setiap kegagalan pertama sebagai kamera mati.
- Status berubah: pada 11 November, Mojongapit Timur (140) timeout dan Mojongapit Utara (141) memberikan placeholder. Kandidat beranda karena itu tidak bergantung pada tiga ID tetap yang pernah bekerja pada audit lama.
- Kandidat utama terakhir: Keplak Sari Barat (134), Alun-alun Area Playground (122), Simpang RSUD Timur (151). Frame live langsung ketiganya diterima sekitar 0,2–0,3 detik pada pemeriksaan sumber terakhir. Ketiganya juga berhasil LIVE di beranda lokal, gambar 640 piksel.

## Perubahan kode

- `lib/upstream.ts`: tambahkan varian placeholder yang ditemukan, pemeriksaan frame pertama stream dengan batas ukuran, penutupan koneksi probe, pesan error sumber yang jelas, dan pengambilan ulang sesi pada retry snapshot setelah sumber menolak autentikasi. Gambar malam tidak ditolak berdasarkan kegelapannya; deteksi memakai hash placeholder yang diketahui.
- `app/api/playback/route.ts`: periksa frame live sebelum memberikan descriptor. Bila live gagal tetapi foto terbaru valid, descriptor memakai `framesOnly` agar kamera tetap dapat dilihat dengan label foto berkala. Bila keduanya tidak tersedia, jangan berikan descriptor tayangan.
- Kedua `camera-player.tsx`: dukung foto berkala dari awal, tampilkan alasan kegagalan, dan retry koneksi sementara sebanyak maksimal tiga kali dengan jeda 5/10/20 detik. Tombol coba lagi mereset batas retry.
- `floating-viewer.tsx`: hentikan pemeriksaan kamera lain saat pemutar dipilih agar koneksi sumber diprioritaskan untuk kamera yang ditonton.
- `home-camera-picks.tsx`, `home-camera-preview.tsx`, `app/page.tsx`: gunakan tiga kandidat utama yang baru diperiksa dan cadangan. Kegagalan preview mengganti kandidat secara otomatis. Jika cadangan tidak cukup, tampilkan keterangan dan coba kembali setelah satu menit; jangan mempertahankan kartu gagal sebagai contoh.

## Verifikasi yang benar-benar dilakukan

- Pemeriksaan sumber lewat HTTPS memakai verifikasi sertifikat proyek yang sama; hanya endpoint publik sumber dipakai. Respons sesi/token tidak disimpan dalam laporan. Bukti audit tersimpan lokal di `.local/camera-diagnosis/source-audit-2026-11-10.json` dan log audit; gambar diagnostik tetap di `.local`.
- Pemeriksaan produksi terbatas membandingkan snapshot dan pemutar Keplak Sari Barat dengan sumber. Tidak mengklaim perbaikan lokal sudah terpasang di produksi.
- Pemeriksaan terarah Chrome DevTools MCP pada server lokal 3012: tiga kandidat utama berhasil LIVE; simulasi kegagalan Keplak Sari Barat menggantinya dengan kandidat cadangan sehingga 122/151/123 kembali LIVE.
- Simulasi kegagalan playback satu kali pada pemutar setelah pause/resume: `unavailable → connecting → connected`, dua permintaan playback, pulih otomatis sekitar 5,7 detik tanpa menekan coba lagi.
- Simulasi descriptor `framesOnly`: pemutar connected dengan gambar terbaru 640 piksel dari blob dan label FOTO BERKALA.
- Ringin Contong melalui API lokal: 503, descriptor tidak diberikan, pesan sumber belum mengirim gambar.
- Regresi protokol dengan mock HTTP terarah: placeholder foto dan stream ditolak; gambar gelap biasa diterima; sesi diperbarui sesudah 403; JPEG live yang terpecah antar-chunk terbaca; live yang valid tidak bergantung pada foto; fallback foto dan penolakan dua endpoint yang gagal bekerja. Pemeriksaan dijalankan melalui `.local/test-camera-fixes.mjs`.
- TypeScript `npx tsc --noEmit --incremental false`: exit 0. `git diff --check`: tidak ada error whitespace. Tidak menjalankan build, Lighthouse, full suite, atau screenshot halaman.

## Kondisi akhir dan lanjutan

Implementasi dan verifikasi lokal selesai sebelum publikasi. Pengguna kemudian memberi perintah eksplisit untuk push dan deploy. Perubahan desain/aset/katalog yang sudah ada sebelum tugas tetap dipertahankan lokal; commit rilis hanya mencakup perbaikan kamera dan bagian beranda yang terkait. Publikasi memakai integrasi GitHub → Vercel proyek `pantaujombang` pada tim Losta. Server lokal berjalan tersembunyi pada port 3012 untuk review.

Skill yang sudah dibaca dalam sesi: responsive, vercel-react-best-practices; panduan Next lokal: loading, linking-and-navigating, dan route handlers. Jangan mengulang audit seluruh katalog untuk lanjutan tanpa kebutuhan baru; status sumber dapat berubah, jadi cukup periksa kandidat/error yang relevan.
