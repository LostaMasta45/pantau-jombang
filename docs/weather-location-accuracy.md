# Pengujian lokasi cuaca

Halaman cuaca sekarang memakai `navigator.geolocation.watchPosition()` dengan `enableHighAccuracy: true`, `maximumAge: 0`, dan timeout 45 detik. Posisi terbaru dipakai untuk prakiraan bila titiknya berada di Kabupaten Jombang, walaupun radius perangkat masih kasar. Label **Lokasiku · perkiraan** menampilkan radius yang diberikan perangkat; posisi tidak dipaksa terlihat lebih presisi daripada data perangkat.

Pembaruan berkala meminta `getCurrentPosition()` setiap sekitar 45 detik jika watch tidak mengirim pembaruan. Posisi presisi yang baru tidak diganti oleh pembacaan jaringan yang lebih kasar dan berdekatan. Posisi yang benar-benar berpindah tetap diikuti. Posisi lebih tua dari dua menit ditandai lama dan tidak dipakai sebagai lokasi terkini.

Pada HP, aktifkan **Precise location / Lokasi presisi**, GPS, dan Wi-Fi. Pada PC, browser biasanya memakai kombinasi Wi-Fi, layanan lokasi Windows, dan IP; hasilnya bisa berupa radius ratusan meter atau kilometer. Izinkan lokasi untuk `http://127.0.0.1:3012` atau origin tempat aplikasi diuji. Jika pusat perangkat berada di luar Kabupaten Jombang, aplikasi mempertahankan titik sebelumnya dan menampilkan pesan wilayah.

Cara uji manual:

1. Buka `http://127.0.0.1:3012/cuaca`.
2. Klik **Lokasiku** dan izinkan lokasi.
3. Pastikan panel menampilkan koordinat, radius `±...`, dan label `Lokasiku terhubung` atau `Lokasiku · perkiraan`.
4. Cocokkan koordinat dengan aplikasi peta di perangkat. Prakiraan harus meminta `/api/weather/forecast?lat=...&lng=...` memakai empat angka desimal dari posisi perangkat.
5. Bergerak atau ubah lokasi simulasi, lalu gunakan **Perbarui lokasi**. Peta dapat dipusatkan ulang dengan **Pusatkan peta**.

Pemeriksaan kode terarah di `scripts/device-location.test.ts` mencakup posisi kasar PC, peningkatan dari posisi kasar ke GPS, perlindungan terhadap lompatan jaringan, perpindahan perangkat, pembacaan kedaluwarsa, timestamp di masa depan, dan posisi invalid. Saat diuji lewat Chrome Profile 1, izin geolocation berada pada `granted`, tetapi callback posisi OS tidak mengirim koordinat simulasi secara konsisten; validasi perangkat nyata tetap perlu dilakukan oleh pengguna pada HP/PC yang akan dipakai.
