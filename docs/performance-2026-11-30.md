# Pengukuran upgrade lokal ? 30 November 2026

Target Lighthouse Performance 100 belum tercapai pada seluruh halaman. Ini adalah hasil build produksi lokal, bukan PageSpeed produksi. Model 3D dan cara pemuatannya tetap dipertahankan.

| Halaman | Perangkat | Baseline | Akhir | LCP akhir | TBT akhir | CLS akhir |
|---|---|---:|---:|---:|---:|---:|
| `/` | desktop | 100 | 99 | 0.38 dtk | 2 ms | 0.00349 |
| `/` | mobile | 89 | 94 | 1.52 dtk | 202 ms | 0.00005 |
| `/pantau` | desktop | 91 | 91 | 1.70 dtk | 0 ms | 0.00000 |
| `/pantau` | mobile | Tidak terukur (NO_FCP) | 76 | 4.83 dtk | 234 ms | 0.00024 |
| `/pantau?view=list` | desktop | 97 | 97 | 1.23 dtk | 0 ms | 0.00245 |
| `/pantau?view=list` | mobile | 63 | 68 | 6.33 dtk | 359 ms | 0.00084 |
| `/cuaca` | desktop | 91 | 93 | 1.51 dtk | 4 ms | 0.00946 |
| `/cuaca` | mobile | 46 | 61 | 7.12 dtk | 480 ms | 0.00267 |

## Kondisi dan batas perbandingan

- Next.js 16.4.3, build baseline `.next-baseline` pada port 3016; kandidat `.next-health` pada port 3017. Baseline mencakup perubahan loader lokal yang sudah ada sebelum implementasi. Build memakai Node.js 22.18.0.
- Lighthouse 13.6.0 dari cache npm sementara, bukan dependency aplikasi; Chrome Reza / Profile 1 versi 158.0.8127.37. Lighthouse memperingatkan engine minimum 22.19; audit berjalan, tetapi ini dicatat sebagai batas reproduksibilitas.
- Desktop: 1350?940, RTT simulasi 40 ms, throughput 10.240 Kbps, CPU ?1. Mobile: 412?823, DPR 1,75, RTT 150 ms, throughput 1.638,4 Kbps, CPU ?4. Satu navigation audit per perangkat/route pada putaran akhir; kategori Performance saja.
- Cache browser dinonaktifkan, storage origin dipertahankan, screenshot audit dinonaktifkan. Cookie dan sesi tidak disalin. Ekstensi profil tetap aktif dan muncul dalam audit unused JavaScript; tidak dihapus atau dinonaktifkan. Cache server/sumber serta aktivitas komputer tidak diisolasi. Angka bukan median/p95 atau eksperimen kausal.
- Baseline mobile peta dan daftar semula gagal NO_FCP. Satu pengulangan terarah menghasilkan skor daftar 63, sedangkan peta tetap gagal; tidak ada baseline skor mobile peta yang sah. Semua delapan hasil akhir memiliki skor tanpa runtimeError/warning. Kandidat sebelum penyesuaian akhir juga diukur; mobile daftar bervariasi 76?68 dan cuaca 66?61. Tidak memilih skor tertinggi sebagai hasil akhir.

## Hasil yang membatasi target

Pada akhir pengukuran, LCP desktop seluruh halaman dan mobile beranda berada di bawah 2,5 detik; LCP mobile peta/daftar/cuaca masih melampaui target. CLS seluruh sampel akhir di bawah 0,1. INP field tidak diukur. Event Timing pada satu sesi interaksi detail kamera mencatat durasi hingga 120 ms; ini bukan bukti p75 INP pengguna. TBT Lighthouse dilaporkan terpisah dan bukan pengganti INP.

Audit menunjuk tile Leaflet sebagai elemen LCP cuaca mobile; tile ditemukan setelah inisialisasi JS dan bergantung pada sumber peta. Prioritas tile ditingkatkan, tetapi target belum tercapai. Pada daftar mobile, logo header menjadi kandidat LCP pada audit; prioritas logo ditingkatkan. Eksekusi JavaScript, ekstensi Chrome yang aktif, dan render peta tetap memengaruhi hasil. Beranda turun 100?99 pada desktop dan naik 89?94 pada mobile; tidak semua metrik membaik.

## Implementasi dan pemeriksaan yang dilakukan

- Worker terpisah, cache atomik, histori tujuh hari, konfirmasi offline, bukti kemiripan visual, gangguan sumber bersama, antrean/cooldown, serta endpoint admin berperan. API publik membaca cache tanpa probe.
- Satu putaran sumber nyata menghasilkan 68 gambar valid dan 8 pemeriksaan ulang; worker berjadwal mengonfirmasi 8 offline setelah pemeriksaan berulang. Angka merupakan pengamatan saat itu, bukan jaminan kondisi kamera sekarang.
- Sembilan pemeriksaan Node terarah lulus: offline/pulih, identik/perubahan jelas, overlay tepi, adegan gelap, restart/timestamp, decoder invalid, cache/lock/antrean/cooldown/ID, gangguan sumber bersama, dan noise/periode pendek. Tidak menjalankan full suite, lint, atau E2E umum.
- Build produksi lokal akhir berhasil beserta pemeriksaan TypeScript bawaan Next.js. Peringatan keamanan Next.js muncul saat build/dev dan beberapa perintah perlu diulang sesuai petunjuk CLI. Versi Next.js perlu ditingkatkan pada pekerjaan keamanan terpisah; upgrade tersebut belum dilakukan.
- Permintaan anonim ke API admin monitoring, pemeriksaan ulang, dan sistem ditolak 401 dengan no-store; ID publik ilegal ditolak 400; GET publik 200 dengan max-age 15. Admin biasa vs superadmin belum diuji dengan sesi akun lokal. Implementasi memakai pemeriksaan authoritative `requireAdmin(true)` pada aksi superadmin.
- Worker dihentikan: setelah heartbeat kedaluwarsa, API melaporkan stopped, seluruh 76 hasil stale, dan nol sehat terverifikasi. Restart memulihkan lock proses mati, mempertahankan histori, dan membangun ulang bukti kesegaran dari satu sampel.
- Pembacaan DOM/CSS terarah pada lebar 390, 768, dan 1280 px tidak menemukan overflow horizontal pada alur publik yang diperiksa. Filter offline menampilkan 8 kamera; favorit dinyalakan/dimatikan; detail dibuka/ditutup; alternatif kategori muncul untuk kamera tanpa koordinat. Tidak ada screenshot atau inspeksi visual tampilan, dan tidak mengklaim QA perangkat fisik. UI admin dengan sesi login lokal belum diperiksa.
- Intro cuaca pada navigasi dengan respons RSC sengaja ditunda 800 ms: diamati 1?100, tanpa reset, durasi overlay 1.986 ms. Mark penutupan intro peta sekitar 2.225 ms dan cuaca 2.115 ms pada kunjungan langsung. Angka ini mengukur intro, bukan seluruh data selesai.
- Font keluarga sama dikonversi TTF 176.288 byte menjadi WOFF2 60.452 byte. Import manifest beranda mempertahankan model landmark dan tidak memuat modul peta/pemutar/cuaca/admin yang diperiksa; fitur berat tetap melalui pemuatan dinamis pada halaman terkait.
- Tidak ada migrasi/data Supabase, perubahan VPS/Cloudflare, push, atau deploy.

Panduan penggunaan: [Monitoring lokal](camera-monitoring-local.md). Bukti audit mentah dan checkpoint disimpan di `.local/` yang diabaikan Git.
