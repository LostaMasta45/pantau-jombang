# Loading Maps/Cuaca dan koneksi kamera — 10 November 2026

## Perubahan

- `ViewportLoading` memindahkan overlay ke `document.body` sesudah hydration. Overlay Maps/Cuaca memakai `position: fixed`, inset nol, dan z-index 2000, sehingga panel kamera, header, dan bottom bar tidak memotong atau menutup loading.
- Tambah fallback route `/pantau` dan `/baru`; fallback `/cuaca` memakai overlay yang sama dengan halaman siap pakai.
- Minimum loading peta pertama turun dari 1800 ms menjadi 600 ms. Peta yang sudah siap tidak menunggu minimum tersebut; ada batas tunggu 10 detik bila sumber tile tidak menyelesaikan pemuatan. Fade tetap 240 ms; reduced motion mematikan transisi overlay.
- Preview kamera beranda memiliki cadangan live langsung → relay → foto berkala setiap 4 detik. Foto didekode sebelum ditampilkan, diberi label FOTO BERKALA, dan koneksi dibersihkan saat kamera keluar viewport/tab tersembunyi. Relay diperbarui sebelum durasi endpoint berakhir.
- Kedua pemutar kamera beralih ke cadangan setelah 6 detik tanpa frame dan mempertahankan status gambar saat relay diperbarui setiap 13 detik.
- Verifikasi sertifikat sumber tetap memakai implementasi dalam commit `0584659`; tidak menambah pengecualian TLS.

## Pemeriksaan yang dilakukan

Chrome DevTools MCP pada Chrome Reza / Profile 1, `http://127.0.0.1:3012`, development server yang sudah ada. Pembacaan DOM/geometri terarah, tanpa screenshot atau snapshot seluruh halaman.

- Mobile 390 × 844: ketiga tautan kamera beranda (170, 96, 145) menampilkan overlay 390 × 844 di (0, 0), termasuk di atas bottom bar, lalu membuka pemutar dengan status connected/LIVE. Sampel waktu klik sampai connected: sekitar 2,8 / 6,6 / 6,3 detik; mengikuti kondisi jaringan/sumber saat diperiksa.
- Ketiga preview beranda menerima live dengan ukuran gambar 640 / 1920 / 640 piksel. Simulasi kegagalan gambar langsung dan relay pada tab lokal menghasilkan FOTO BERKALA untuk ketiganya dengan gambar berhasil didekode. Setter gambar browser dipulihkan sesudah simulasi.
- Snapshot `/api/stream/{id}?mode=single` ketiganya mengembalikan HTTP 200/image-jpeg. Pada pemeriksaan awal, sumber langsung sempat memberi ERR_EMPTY_RESPONSE/timeout; ini alasan jalur cadangan diperkuat.
- Bottom bar: peta yang sudah dimuat membuka/menutup loader penuh layar sekitar 480 ms. Bottom bar Cuaca dan tautan Cuaca pada header peta juga menampilkan overlay penuh layar sampai siap.
- Desktop 1280 × 900: akses Cuaca dari kartu beranda serta Maps dari header Cuaca menghasilkan overlay 1280 × 900, lalu menutup normal. Tidak ditemukan overflow horizontal pada ukuran yang diperiksa.
- Sampel zoom peta setelah tab dibawa ke depan: p95 interval frame sekitar 6 ms, maksimum 79 ms, satu long task 70 ms. Sampel animasi hujan 3 detik berpindah frame 6 → 7 → 8; p95 interval frame 6 ms, maksimum 170 ms. Ini sampel lokal singkat, bukan jaminan FPS semua perangkat. Sampel awal saat tab tidak dibawa ke depan mengalami throttling dan tidak dipakai sebagai ukuran kelancaran.
- Endpoint hujan sempat tidak tersedia, kemudian pulih: HTTP 200, enabled true, 18 frame, status available. UI berhasil menampilkan lapisan dan memutar waktu hujan.
- `npx tsc --noEmit --incremental false`: exit 0 setelah perubahan akhir. `git diff --check`: tanpa error whitespace. Tidak menjalankan build, full suite, Lighthouse, atau deploy manual.

## Batas dan kondisi workspace

- Perubahan beranda, katalog, aset, dan konfigurasi yang sudah ada sebelum tugas dipertahankan lokal; commit perbaikan ini hanya mencakup file yang diubah untuk tugas ini.
- `.vercel/project.json` mengarah ke `pantaujombang` pada tim `losta-mastas-projects`. MCP saat pemeriksaan terhubung ke tim lain; akses proyek ini ditolak 403 dan pembuatan tautan consent tim mengembalikan 404. Proyek bernama `pantau-jombang` pada tim lain bukan dasar verifikasi produksi domain utama. CLI `whoami` juga mengalami network timeout. Tidak mengubah binding proyek atau mengklaim verifikasi deployment produksi berhasil.
- Skill yang sudah dibaca: responsive, vercel-react-best-practices; panduan Next lokal: loading.md dan linking-and-navigating.md. Tidak ada pekerjaan Supabase pada tugas ini.
