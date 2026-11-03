# Statistik pengunjung: sumber, status, dan cara memeriksa

## Status produksi setelah deployment ? 3 November 2026

Produksi sudah aktif di https://pantaujombang.web.id. Endpoint config mengembalikan `enabled=true`; statistik mengembalikan `collection.enabled=true` dan `reason=active`. Saat verifikasi, satu browser nyata tercatat sebagai online 1, pengunjung hari ini 1, dan total kunjungan 1. Dua pembukaan halaman pada browser tersebut menghasilkan dua event tanpa menggandakan pengunjung/sesi. Angka ini adalah snapshot verifikasi, bukan angka yang dijamin tetap sama.

Dashboard menerima pesan `changed` melalui WebSocket dan mengambil ringkasan baru 2.710 ms setelah pesan pada sampel yang diukur, tanpa menunggu polling 30 detik. Counter publik tetap diperbarui melalui polling/cache; tidak dijanjikan mengikuti dashboard secara instan. Detail deployment dan batas pemeriksaan: `deployment-2026-11-03.md`.

## Hasil pemeriksaan sebelum deployment ? 3 November 2026

MCP yang terhubung menunjuk proyek Pantau Jombang `qkxiradqbkboxsvlpgsj`. Query baca saja ke `cctv_public_stats()` menghasilkan online 0, hari ini 0 dan total kunjungan 0, dengan `startedAt=null`. Tabel event, sesi dan agregat harian semuanya memiliki 0 baris. Tidak ada data contoh yang dimasukkan saat pekerjaan UI ini.

Endpoint lokal `/api/stats/public` mengembalikan angka yang sama dari RPC tersebut. Metadata baru melaporkan `collection: {enabled: false, reason: 'local'}`. `/api/analytics/config` juga mengembalikan `enabled: false`. Localhost sengaja tidak dicatat.

Pada pemeriksaan ini, `https://pantaujombang.web.id/api/analytics/config` dan `/api/stats/public` masih mengembalikan HTTP 404. Artinya implementasi analitik ini belum tersedia pada domain publik tersebut. Jangan menyebut fitur ini sudah mengukur pengunjung produksi, dan jangan menafsirkan nol sebagai bukti bahwa tidak ada orang yang membuka versi produksi lama. Deployment dan pengaktifan pencatatan produksi belum dilakukan dalam pekerjaan ini.

## Asal angka

- Browser mengirim event halaman publik ke `/api/analytics/events`. Heartbeat dikirim setiap 30 detik saat tab terlihat. `/admin` tidak memulai pencatatan pengunjung.
- Server memvalidasi origin, payload, kamera dan laju permintaan, lalu menjalankan `cctv_record_event` di Supabase. Cookie ID browser acak bertanda tangan dipakai untuk menggabungkan aktivitas browser.
- Endpoint publik menjalankan `cctv_public_stats`; endpoint admin menjalankan `cctv_admin_summary`. Grafik, aktivitas dan kartu membaca respons tersebut tanpa angka acak, seed atau fallback contoh.
- Metadata pencatatan berasal dari konfigurasi server yang juga menentukan apakah event diterima. Koneksi channel Realtime hanya menandakan sinyal pembaruan tersambung; itu bukan bukti ada pengunjung atau event baru.
- Saat permintaan gagal, UI mempertahankan snapshot terakhir beserta waktu pembacaannya dan menunjukkan pembaruan tertunda. Nilai yang belum tersedia ditampilkan sebagai tanda pisah, bukan nol rekaan.

## Arti metrik dan batasnya

| Metrik | Definisi |
| --- | --- |
| Online | Browser dengan aktivitas dalam 90 detik terakhir; bukan koneksi manusia yang diketahui pasti |
| Pengunjung hari ini | ID browser unik pada tanggal Asia/Jakarta |
| Total kunjungan | Akumulasi sesi; sesi baru setelah tidak aktif selama 30 menit |
| Halaman | Event pembukaan halaman publik yang berhasil dicatat |
| Total browser-hari pada grafik | Jumlah browser unik pada setiap hari; browser yang datang pada beberapa hari bisa dihitung pada tiap hari tersebut |
| Aktivitas | Maksimal 50 browser online terbaru; ringkasan beranda/penjelajah/menonton hanya untuk daftar ini |
| Lokasi | Area perkiraan berizin, maksimal 1.000 terbaru dalam 24 jam; tidak semua pengunjung membagikan lokasi |

Perangkat/browser berbeda, cookie yang dihapus, pemblokir request dan otomatisasi yang tidak terdeteksi dapat memengaruhi hitungan. Penyaringan user-agent bot bukan jaminan semua otomatisasi tersaring. Lokasi bukan GPS presisi dan dapat memiliki radius lebih besar dari 1 km. Statistik ini adalah estimasi aktivitas browser, bukan identifikasi orang.

## Cara cek setelah fitur diterbitkan dan pencatatan aktif

1. Pada domain produksi, buka `/api/analytics/config`: `enabled` harus `true`. Dashboard juga harus menunjukkan **Pencatatan aktif**. Jika masih 404 atau nonaktif, jangan mengharapkan angkanya bertambah.
2. Buka halaman publik dari perangkat/browser lain dengan cookie terpisah. Di Network, pastikan POST `/api/analytics/events` mendapat 200. Tidak perlu menyetujui lokasi untuk ikut hitungan umum.
3. Tunggu 30–60 detik dan periksa dashboard. Satu browser baru seharusnya dapat menambah online, pengunjung hari ini dan sesi kunjungan. Refresh pada browser yang sama tidak menambah browser unik hari itu; pembukaan halaman tetap dapat menambah pageviews.
4. Bandingkan agregat di `/api/stats/public`. Endpoint ini memakai cache CDN 30 detik dengan stale-while-revalidate 30 detik, sementara UI polling setiap 30 detik. Pada respons yang stale, propagasi dapat lebih lama dari satu interval; bandingkan juga timestamp, bukan angka saja.
5. Tutup halaman publik dan tunggu lebih dari 90 detik plus jeda pembaruan. Browser tersebut tidak lagi termasuk online. Total kunjungan tetap tersimpan.
6. Bila perlu, cocokkan melalui query baca saja di proyek yang benar:

```sql
select public.cctv_public_stats();
select count(*) as event_rows from public.cctv_events;
select count(*) as session_rows from public.cctv_sessions;
select day, visitors, visits, pageviews
from public.cctv_daily
order by day desc
limit 7;
```

Hindari mengisi tabel dengan event palsu untuk membuat dashboard tampak aktif. Uji produksi yang benar adalah aktivitas nyata dari browser yang membuka halaman publik, dengan status pencatatan aktif.

## Perubahan UI

Halaman publik memiliki kartu angka, status pencatatan, timestamp, refresh dan penjelasan hitungan. Dashboard memiliki indikator sumber/status, panduan verifikasi, grafik pengunjung/kunjungan/halaman dengan pemilihan hari dan tabel angka, aktivitas berbentuk daftar adaptif serta ringkasan lokasi berizin. Layout mobile dan desktop memakai satu sumber data.

Motion yang sudah terpasang dipakai untuk entrance opacity singkat, crossfade antarsnapshot angka asli, perpindahan indikator metrik grafik dan perubahan daftar aktivitas. Angka tidak melewati nilai perantara buatan. Perpindahan layout grafik menghormati reduced motion; opacity tetap dipakai untuk menyampaikan perubahan. Tidak ada dependensi baru.

Pemeriksaan pada pekerjaan ini terbatas pada source, respons API baca saja dan query MCP. Tidak ada build, typecheck, lint, full suite, screenshot atau pemeriksaan visual lintas viewport. Alur tulis produksi belum diuji karena fitur belum diterbitkan dan pencatatan masih nonaktif; desain responsif serta motion belum dinilai pada perangkat fisik.
