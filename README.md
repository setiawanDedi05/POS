# POS Offline Android

React Native CLI **0.88.1**, React **19.3.0**, TypeScript, dan SQLite melalui **OP-SQLite 19.0.6**. Project ini tidak menggunakan Expo, Expo modules, atau layanan backend. Kasir, katalog, pelanggan/kasbon, pembatalan, laporan/CSV, backup/restore, serta struk/share dan adapter Bluetooth sudah terhubung. Hasil validasi dan batas pengujian ada di [docs/VALIDATION.md](docs/VALIDATION.md).

## Menjalankan

Prasyarat: Node 22.13+/24.3+ yang sesuai `package.json`, JDK 17, Android Studio dan Android SDK. Konfigurasi SDK/build tools mengikuti `android/build.gradle`. Minimum perangkat Android 8.0/API 26. Identitas development: `com.posoffline`; branding dan signing produksi belum ditetapkan.

```sh
npm ci
npm start
```

Pada terminal lain, dengan emulator atau perangkat yang sudah disiapkan:

```sh
npm run android
```

`npm run android` membangun, memasang, dan membuka aplikasi pada perangkat tujuan. Build tanpa memasang aplikasi:

```sh
npm run build:android
```

Skrip Android meneruskan executable Node aktif melalui `NODE_BINARY` agar Gradle memakai versi yang sama dengan npm. Jika menjalankan Gradle langsung, set `NODE_BINARY` ke path Node yang memenuhi versi project.

APK debug berada di `android/app/build/outputs/apk/debug/app-debug.apk`. Keystore debug bawaan hanya untuk pengembangan. Jangan gunakan konfigurasi signing debug untuk distribusi produksi.

## Validasi

```sh
npm run typecheck
npm run lint
npm test
npm run bundle:android
npm run test:android
npm run build:android
```

Test TypeScript memakai SQLite nyata dari `node:sqlite`, bukan mock SQL. Test Kotlin memeriksa enkripsi AES-GCM/PBKDF2, kata sandi salah, dan ciphertext yang diubah.

## Status implementasi

- Android React Native CLI, Metro/Babel, adapter OP-SQLite, setup PIN lokal, dan navigasi Beranda/Kasir/Produk/Pelanggan/Riwayat sudah terhubung.
- Repository/domain sudah mencakup produk, checkout atomik, produk custom otomatis masuk katalog, pelanggan, kasbon FIFO, pembatalan, laporan, CSV, dan snapshot/restore atomik. Pengujian domain tersedia di `tests/store.test.ts`.
- Modul Kotlin untuk PIN dengan Android Keystore, kriptografi backup, dan Bluetooth Classic sudah ditulis. Printer fisik belum tersedia untuk validasi.
- Katalog mendukung tambah/ubah/nonaktifkan, kategori, kode unik, barcode opsional, dan harga jual tanpa stok.
- Tersedia 13 kategori awal toko retail, termasuk Sembako, Makanan Ringan, Minuman, Perawatan Diri, dan Kebutuhan Bayi. Migrasi menambah kategori tanpa menghapus kategori/produk lama; backup versi 1 tetap dapat dipulihkan.
- Input harga katalog/custom dan nominal pembayaran memakai format Rupiah saat mengetik (contoh `Rp 15.000`), dengan integer Rupiah untuk penyimpanan/perhitungan. Format CSV tetap angka tanpa pemisah ribuan sesuai template.
- Kasir mendukung keranjang lintas tab, jumlah barang, produk custom, tunai/kembalian, transfer/QRIS manual, dan kasbon penuh/sebagian. Produk custom masuk katalog hanya setelah checkout berhasil; nama yang sama menawarkan produk lama atau produk berbeda.
- Pelanggan cukup nama dengan ID terpisah; nama sama tidak digabung otomatis. Saldo kasbon dan transaksi pelanggan dapat dilihat. Riwayat/detail memakai snapshot item tersimpan.
- Kamera barcode menggunakan CameraX 1.7.0 dan model ML Kit 17.3.0 yang dibundel di APK. Izin kamera diminta saat tombol Scan barcode digunakan; pencarian manual tetap tersedia.
- Tahap berikutnya: UI pelunasan kasbon, pembatalan, laporan, pemilih file/backup/restore, serta share/cetak struk.
- Sudah dipasang dan diuji pada emulator Vivo_v15: navigasi, draft keranjang/custom, pratinjau kembalian/kasbon, validasi pembayaran manual, serta buka/batal kamera. Tidak ada transaksi uji yang disimpan ke toko pengguna. Pemindaian barcode barang fisik, printer fisik, dan kesiapan rilis belum dinyatakan. Hasil verifikasi aktual dicatat di `docs/IMPLEMENTATION_PLAN.md`.

## Dokumen

- [Aturan agent](AGENTS.md)
- [Kebutuhan](docs/REQUIREMENTS.md)
- [Arsitektur](docs/ARCHITECTURE.md)
- [Tahapan implementasi](docs/IMPLEMENTATION_PLAN.md)

Skill Ponytail dan Caveman dipasang lokal di `.agents/skills/`; konfigurasi global tidak diubah.

## Jika Metro terputus di emulator

Pada pengujian Vivo_v15, koneksi default `10.0.2.2:8081` pernah terputus saat mengunduh bundle. Gunakan jalur ADB reverse:

```sh
adb -s emulator-5554 reverse tcp:8081 tcp:8081
```

Sesuaikan serial perangkat dari `adb devices`. Buka React Native Dev Menu → Change Bundle Location → isi `127.0.0.1:8081` → Apply Changes, lalu mulai ulang proses aplikasi jika unduhan sebelumnya tertahan. Tidak perlu menghapus data atau mengubah konfigurasi jaringan aplikasi produksi.

### Pembaruan katalog dan keuangan

Kategori Rokok, kode otomatis (contoh RKK-SMPR-001), barcode CODE128, serta pilihan kategori/satuan yang dapat dicari tersedia pada produk. Satuan sendiri dapat diketik. Kasbon mendukung cicilan FIFO, pelunasan, dan pembatalan dengan jejak pengembalian uang manual. Tab Laporan memisahkan tanggal penjualan, penerimaan dan pengembalian; saldo kasbon selalu saldo terkini.

Menu Produk menyediakan template/import/export CSV. Kode CSV adalah identitas untuk pembaruan produk, harga berupa angka bulat tanpa pemisah, dan barcode kosong mengikuti kode. Periksa pratinjau sebelum mengonfirmasi import. Export laporan tersedia melalui pemilih lokasi Android.

Pengujian transaksi terpisah: `npm run build:qa -- -PreactNativeArchitectures=arm64-v8a` menghasilkan `android/app/build/outputs/apk/qa/app-qa.apk` dengan package `com.posoffline.qa`. Aplikasi QA mempunyai data/PIN tersendiri dan membutuhkan Metro. Jangan memakai data toko nyata di aplikasi QA.

### Backup, restore, dan struk

Buka **Pengaturan** untuk mengubah profil toko serta **Backup & restore**. Backup memakai kata sandi 8–128 karakter tersendiri. File dienkripsi AES-256-GCM dan disimpan ke lokasi pilihan melalui Android; aplikasi membaca ulang file untuk memverifikasi hasil tulis. PIN tidak disertakan. Pengingat backup tampil di Beranda jika belum ada backup berhasil pada tanggal lokal hari ini.

Untuk restore: pilih Pulihkan backup, isi kata sandi, pilih file, periksa ringkasan, lalu setujui penggantian seluruh data. Buat backup pengaman data lama dengan kata sandi/lokasi pilihan sebelum penggantian dimulai. Membatalkan pemilih atau kegagalan verifikasi tidak mengganti database. Validasi berlangsung di database memori, sehingga tidak membuat file staging plaintext. Penggantian tabel atomik dalam transaksi SQLite; WAL dengan synchronous FULL dipakai untuk ketahanan commit. PIN perangkat tetap. Instalasi baru membuat PIN baru terlebih dahulu, kemudian membuka menu restore.

Struk tersedia pada detail transaksi lewat **Struk / cetak ulang**. Bagikan PDF/gambar melalui pemilih aplikasi Android, atau pilih printer paired setelah memberi izin Bluetooth. Pasangkan printer melalui pengaturan Android terlebih dahulu. Cetak ulang melalui riwayat ditandai SALINAN. Kasbon pada struk memakai nominal saat penjualan, sehingga cicilan berikutnya tidak mengubah struk awal.

Printer awal memakai Bluetooth Classic SPP ESC/POS, lebar 58 mm/384 dot dan cetak raster. BLE serta model 80 mm belum ditargetkan. Kecocokan model, hasil kertas, dan kalibrasi memerlukan printer fisik. Pengiriman dibatasi waktu 20 detik; periksa hasil cetak sebelum mengulang setelah kegagalan karena kertas bisa tercetak sebagian. Kegagalan cetak tidak menulis ulang status keuangan.

APK mandiri tanpa Metro: `npm run build:offline -- -PreactNativeArchitectures=arm64-v8a`. APK test mandiri terpisah: `npm run build:qa:offline -- -PreactNativeArchitectures=arm64-v8a`. Keduanya memakai signing development; bukan publikasi produksi. Build development biasa tetap tersedia melalui skrip sebelumnya.


### Tema Claymorphism

Tema lavender, mint, dan peach diterapkan pada login, dashboard, kasir, katalog, pelanggan, riwayat, laporan, pengaturan, serta modal. Ikon vektor lokal dan ikon launcher baru bekerja offline. Token warna/bayangan berada di `src/shared/ui/theme.ts`; komponen bersama di `src/shared/ui/`. Barcode dan struk cetak tetap hitam-putih. Pratinjau dan hasil validasi desain tersedia di [docs/design/README.md](docs/design/README.md); screenshot memakai data contoh terpisah.

### Cetak barcode produk

Buka **Produk → Cetak barcode**, tentukan 1–20 label, pilih printer yang sudah dipasangkan, lalu konfirmasi cetak. Label berisi nama, harga/satuan, barcode CODE128 dan nilainya. Barcode produk digunakan jika tersedia; produk lama tanpa barcode memakai kode produk. Konflik identitas ditolak agar hasil scan tidak memilih produk yang salah.

Target printer thermal 58 mm, 384 dot, Bluetooth Classic SPP ESC/POS. Lebar batang minimal 2 dot dan ruang kosong minimal 10 modul per sisi; barcode terlalu panjang ditolak. Batas pengiriman label 22–60 detik sesuai jumlah. Kegagalan tidak mengubah transaksi atau katalog; periksa kemungkinan hasil sebagian sebelum mengulang. Hasil kertas dan pemindaian wajib diuji pada printer fisik.

Cetak beberapa produk tersedia melalui **Produk → Cetak barcode banyak produk**. Cari dan pilih produk, isi jumlah 1–20 per produk, maksimal total 100 label. Pencarian tidak menghapus pilihan. Semua label dan identitas barcode divalidasi sebelum pengiriman pertama. Produk dikirim berurutan; kegagalan menghentikan antrean dan menyebutkan produk serta jumlah label sebelumnya yang sudah dikirim. Periksa hasil sebagian sebelum mengulang. Pilihan/jumlah label tidak disimpan ke katalog atau transaksi.

Pengiriman printer portabel memakai paket maksimal 256 byte, jeda 30 ms dan raster 24 baris untuk mengurangi lonjakan data. Timeout printer menghitung waktu tanpa progres pengiriman, bukan durasi total cetak. Flush/pengiriman berhasil belum menjamin hasil kertas. Kalibrasi dan pengujian S85 masih diperlukan.

### Versi APK otomatis

`versionName` mengikuti `version` di package.json (contoh `1.0.0`). Skrip `build:android`, `build:offline`, `build:qa`, dan `build:qa:offline` otomatis menaikkan `versionCode` di `android/build-version.json` satu kali setiap pemanggilan. Contoh: `1.0.0 (2)`, berikutnya `1.0.0 (3)`. QA tetap memiliki suffix `-qa`. Nomor yang sudah dialokasikan tetap terpakai jika build gagal agar tidak dipakai ulang. Commit file counter bersama perubahan rilis; jangan turunkan nilainya. Test, bundle JS, `npm run android`, dan Gradle langsung memakai versi saat ini tanpa menaikkannya.


## Workflow developer

Panduan struktur fitur, format kode, editor, dan pre-commit ada di [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). Jalankan `npm ci` untuk mengaktifkan hook, lalu `npm run check` sebelum review. Hook melakukan format/lint staged dan typecheck; tidak menjalankan tes aplikasi atau build Android.
