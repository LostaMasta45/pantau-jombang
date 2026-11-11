# Kamera gagal dibuka: pemeriksaan sumber dan perbaikan aplikasi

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
