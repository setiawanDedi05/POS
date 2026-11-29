# Panduan Agent POS Android

## Tujuan dan sumber keputusan

Bangun POS Android offline untuk satu toko dan satu perangkat kasir aktif, memakai React Native, TypeScript, dan SQLite tanpa backend. Bahasa aplikasi Indonesia, mata uang Rupiah. Kebutuhan yang disetujui ada di `docs/REQUIREMENTS.md`, rancangan di `docs/ARCHITECTURE.md`, dan tahap kerja di `docs/IMPLEMENTATION_PLAN.md`.

Implementasi telah diotorisasi melalui instruksi “gas”. Stack dikoreksi pengguna menjadi React Native CLI tanpa Expo. Kerjakan dan validasi scope yang diminta sampai selesai tanpa meminta ulang persetujuan rutin.

## Skill lokal dan efisiensi

- Skill berikut dipasang hanya di project ini, bukan konfigurasi global. Baca file skill saat pertama kali menerapkannya dalam sesi; jangan memuat ulang tanpa kebutuhan.
- Gunakan [Ponytail](.agents/skills/ponytail/SKILL.md), level full, untuk pekerjaan kode: perubahan terkecil yang menyelesaikan seluruh kebutuhan, gunakan pola yang sudah ada, hindari abstraksi dan dependensi tanpa kebutuhan nyata. Sumber: https://github.com/DietrichGebert/ponytail/tree/main/skills/ponytail.
- Gunakan [Caveman](.agents/skills/caveman/SKILL.md) untuk jawaban ringkas dalam Bahasa Indonesia, dengan fakta, angka, negasi, dan bukti validasi tetap utuh. Dokumen dan kode tetap ditulis dengan bahasa normal. Sumber: https://github.com/JuliusBrussee/caveman/tree/main/skills/caveman.
- Instruksi pengguna dan kebutuhan POS yang disetujui tetap diutamakan. Penyederhanaan tidak boleh menghilangkan validasi keuangan, keamanan backup, penanganan kegagalan, aksesibilitas, atau pengujian yang diperlukan.
- Penghematan token belum diukur pada project ini. Hindari pembacaan berulang dan output tool berlebihan; jangan menjanjikan persentase penghematan.

## Batas produk

- Android native, portrait, satu toko dan satu perangkat aktif. Tidak ada sinkronisasi atau akun server.
- Tidak ada pengelolaan stok, stok masuk, penyesuaian persediaan, atau pembatasan penjualan berdasarkan stok.
- Tidak ada diskon, pajak, biaya layanan, supplier, modul pembelian, retur sebagian, bunga kasbon, batas kredit, atau jatuh tempo wajib pada versi pertama.
- PIN hanya untuk membuka aplikasi. Tidak ada fitur lupa PIN atau permintaan PIN tambahan untuk transaksi, kasbon, atau pembatalan.
- Transfer dan QRIS dicatat berdasarkan konfirmasi manual kasir; jangan menampilkan seolah pembayaran telah diverifikasi penyedia.

## Aturan implementasi

- Verifikasi React Native stabil terbaru dan kompatibilitas SQLite, kamera, serta printer sebelum scaffold. Kunci versi dan lockfile; jangan menebak kompatibilitas library.
- Gunakan React Native CLI native Android dan TypeScript strict, tanpa Expo atau Expo modules. SQLite memakai OP-SQLite; modul perangkat Android dihubungkan langsung melalui React Native.
- Pisahkan UI, aturan bisnis, penyimpanan SQLite, serta adapter printer/file/kamera. Hindari abstraksi atau dependensi yang tidak dibutuhkan.
- Simpan nominal sebagai integer Rupiah; jangan gunakan floating point untuk perhitungan uang. Kuantitas barang adalah bilangan bulat positif.
- Simpan waktu sebagai timestamp UTC dan tampilkan/filter menurut tanggal lokal perangkat. Simpan konteks zona waktu transaksi agar perubahan zona waktu tidak diam-diam mengubah pengelompokan historis.
- Semua query menggunakan parameter terikat. Terapkan foreign key, constraint, migrasi skema, dan transaksi database pada perubahan yang saling terkait.
- Checkout harus atomik dan aman terhadap ketukan ganda. Snapshot nama/harga produk pada baris transaksi; perubahan katalog tidak mengubah riwayat.
- Produk custom otomatis masuk katalog hanya ketika checkout berhasil, termasuk kasbon. Kode otomatis, kategori awal “Umum”. Nama sama tidak otomatis menggabungkan atau menimpa produk.
- Catatan keuangan tidak diedit/dihapus langsung. Koreksi berupa pembatalan/reversal dengan alasan, hubungan ke catatan asal, dan jejak audit.
- Printer bekerja setelah transaksi tersimpan. Kegagalan cetak tidak boleh membatalkan, menggandakan, atau mengubah status transaksi.
- Backup lengkap wajib terenkripsi memakai kata sandi tersendiri. Jangan menyimpan kata sandi atau PIN sebagai teks biasa, menaruh secret di source, atau mencatat data pelanggan/backup ke log.
- Restore harus memvalidasi file, memberi ringkasan, membuat backup data lama, dan mengganti data dengan aman. Jangan membuat restore yang menggabungkan dua database transaksi.
- CSV hanya untuk produk dan export laporan. Jangan membuat import transaksi atau kasbon melalui CSV tanpa perubahan scope.

## Validasi dan komunikasi

- Tulis pengujian bermakna untuk perhitungan uang, checkout atomik/idempoten, kasbon, reversal, import, dan restore. Sertakan regresi ketika memperbaiki bug pada alur tersebut.
- Jalankan typecheck, lint, pengujian terkait, dan build Android sesuai fase. Tentukan perintah nyata setelah scaffold; jangan mencantumkan hasil seolah sudah dijalankan.
- Uji UI pada emulator/perangkat bila tersedia. Nyatakan jelas mana yang diuji melalui kode, emulator, dan perangkat fisik.
- Target printer awal: thermal 58 mm, Bluetooth Classic, ESC/POS. Dukungan belum terbukti sampai ada pengujian model fisik. Jangan menjanjikan semua printer Bluetooth kompatibel.
- Pertahankan perubahan lokal pengguna. Jangan memasang aplikasi ke perangkat, merilis, atau mengirim data keluar tanpa otorisasi yang sesuai.
- Laporkan perubahan, hasil validasi, dan keterbatasan secara ringkas dalam Bahasa Indonesia. Keputusan teknis rutin dapat diambil agent; perubahan perilaku produk yang belum disepakati harus dibahas.

## Build dan pengujian offline

- APK mandiri memakai `npm run build:offline -- -PreactNativeArchitectures=arm64-v8a`; bundle tertanam dan dev support dinonaktifkan. `build:android` biasa tetap membutuhkan Metro.
- Gunakan `npm run build:qa:offline -- -PreactNativeArchitectures=arm64-v8a` untuk package test `com.posoffline.qatest`. Jangan mengubah data/PIN `com.posoffline` maupun QA yang sudah digunakan untuk keperluan tes.
- Saat menguji UI, gunakan APK mandiri atau hentikan perubahan source agar Fast Refresh tidak mengosongkan form atau mengembalikan layar PIN di tengah pengujian.
- Backup/restore: validasi di SQLite memori; safety backup diverifikasi baca ulang sebelum penggantian non-kosong; metadata restore ikut transaksi yang sama. Instalasi bersih membuat PIN baru, lalu dapat restore tanpa backup database kosong.
- Printer: render raster ESC/POS 384 dot, paired Classic SPP. Tidak ada perubahan finansial dari aksi cetak/share. Kegagalan/pengiriman byte tidak membuktikan kondisi kertas; kompatibilitas memerlukan perangkat fisik.
