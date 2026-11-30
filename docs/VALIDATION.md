# Validasi POS Offline — 29 November 2026

## Hasil otomatis

| Pemeriksaan | Hasil |
|---|---|
| TypeScript (`npm run typecheck`) | Lulus |
| ESLint (`npm run lint`) | Lulus |
| Domain/SQLite (`npm test`) | 40 tes lulus |
| Native JVM (`npm run test:android`) | 9 tes lulus |
| APK utama & QA mandiri arm64-v8a | Build lulus |
| Bundle tertanam dalam APK | `assets/index.android.bundle` tersedia |

Pengujian mencakup transaksi atomik/idempoten, snapshot produk, kasbon FIFO, reversal tanpa refund ganda, CSV, kategori/satuan, kode/barcode, migrasi/restore v1–v4, validasi tipe/identitas/tanggal backup, backup dibatalkan/gagal, restore instalasi bersih, tanggal arsip/restore terpisah, struk 500 item panjang, AES-GCM dan format raster ESC/POS.

Crash recovery diuji pada database file SQLite WAL dengan penghentian proses di tengah `Store.replaceSnapshot`, tanpa sempat menjalankan rollback di JavaScript. Pembukaan ulang mempertahankan seluruh data sebelum restore. Ini pengujian proses Node/SQLite, bukan force-kill restore Android. Kegagalan tulis/penolakan penyimpanan diuji melalui adapter/domain dan pemetaan error JVM; penyimpanan Android belum dibuat penuh secara fisik.

## Perjalanan emulator offline

Paket `com.posoffline.qatest`, emulator API 33 headless read-only, terpisah dari Vivo_v15 dan data toko utama. ADB reverse Metro dihapus dan mode pesawat aktif. APK menggunakan bundle tertanam dengan dev support dimatikan.

1. Setup toko dan PIN test, tambah pelanggan, checkout custom Rp100.000 sebagai kasbon penuh.
2. Buka struk, buat PDF dan PNG melalui chooser Android, lalu batalkan berbagi tanpa memilih penerima. PDF valid 1 halaman; PNG 384×674 diperiksa visual. Struk mencatat kasbon awal dan salinan berikutnya bertanda SALINAN.
3. Akses printer saat Bluetooth nonaktif menghasilkan pesan yang sesuai; transaksi tetap tersimpan.
4. Simpan backup terenkripsi melalui DocumentsUI; baca ulang/verifikasi file berhasil. Tambahkan pelanggan penanda sesudah backup.
5. Kata sandi salah ditolak. Kata sandi benar menghasilkan ringkasan 1 transaksi/0 pembayaran. Konfirmasi yang tidak sama ditolak; setelah kedua input benar, backup pengaman berhasil dan restore penuh selesai.
6. Pelanggan penanda sesudah backup hilang, menunjukkan penggantian penuh. PIN perangkat sebelum restore masih membuka aplikasi. Pengingat backup harian tidak tampil setelah backup hari yang sama.
7. Bayar kasbon Rp40.000 tunai, lalu lunasi Rp60.000 Transfer. Transfer memerlukan konfirmasi manual sebelum simpan.
8. Batalkan pembayaran Rp60.000 dengan alasan dan pencatatan pengembalian; kasbon terbuka kembali Rp60.000.
9. Batalkan penjualan; pratinjau hanya mengembalikan pembayaran Rp40.000 yang masih aktif dan menghapus utang Rp60.000. Riwayat menampilkan Dibatalkan; laporan tetap memisahkan kejadian penerimaan/pengembalian.
10. Force-stop aplikasi test, salin database dan WAL fixture, lalu periksa melalui Store dan SQLite. Integritas dan validator snapshot lulus.

| Rekonsiliasi database native | Hasil |
|---|---:|
| Penjualan / dibatalkan | 1 / 1 |
| Pembayaran | 2 |
| Penerimaan | Rp100.000 |
| Refund | 2 / Rp100.000 |
| Penerimaan bersih | Rp0 |
| Sisa kasbon | Rp0 |

File log dan artefak test sesi berada di `/private/tmp/pos-final-*`. File tersebut memakai data fixture, bukan data toko utama. Tidak ada PIN pengguna yang dibaca/reset, transaksi toko utama yang dibuat/dibatalkan, atau pengiriman struk ke pihak lain.

## Pengujian fisik yang masih diperlukan

- Scan barcode kemasan dan CODE128 hasil generate pada kamera perangkat fisik.
- Pair printer 58 mm Bluetooth Classic ESC/POS; catat model dan firmware. BLE dan printer 80 mm berada di luar target awal.
- Cetak tunai, kasbon, nama panjang, struk banyak item dan salinan; periksa lebar 384 dot, kontras, pemotongan baris, jarak feed, serta karakter.
- Uji kertas habis, printer mati dan putus koneksi. Periksa kemungkinan cetak sebagian sebelum mencoba ulang. Batas pengiriman saat ini 20 detik; kalibrasi harus didasarkan pada model nyata.
- Verifikasi denial izin dan storage penuh pada perangkat nyata. Keberhasilan pengiriman byte tidak membuktikan kertas sudah keluar.

APK ditandatangani dengan kunci development. Hasil build ini bukan bukti signing produksi, distribusi Play Store, atau kompatibilitas semua model printer.

Pemeriksaan startup akhir juga lulus setelah APK mandiri terbaru dipasang ulang pada paket test: layar PIN tampil, PIN test tetap membuka toko, dan riwayat Dibatalkan tetap ada saat offline. APK utama mandiri telah diperbarui di Vivo_v15 menggunakan install `-r`, tanpa reset data/PIN.


## Pembaruan desain Claymorphism

- Warna, bayangan clay, input recessed, tombol/ikon, navigasi dan launcher diperbarui; alur data dan perhitungan tetap menggunakan fungsi yang sama.
- Typecheck, lint, 40 tes domain/SQLite, 9 tes JVM, dan build APK mandiri lulus setelah integrasi react-native-svg 15.16.1. Audit npm saat pemasangan: 0 vulnerability.
- Screenshot diperiksa pada emulator API 33 (sekitar 411 dp dan 343 dp). Pemilihan produk, penambahan jumlah 2 × Rp8.500, pembayaran draft Rp20.000 dengan kembalian Rp3.000, pembuangan draft, seluruh tab, kategori/satuan, format Rp1.234.567, serta preview barcode/camera-cancel diperiksa.
- Masalah label membungkus satu huruf pada layar kecil diperbaiki dan screenshot diperiksa ulang. Screenshot final dan batas fallback tersedia di docs/design/README.md.
- Aplikasi utama serta varian QA/test di Vivo_v15 diperbarui tanpa reset. Startup aplikasi utama berhasil; tidak ada PIN pengguna yang dibaca/diisi. Pemeriksaan desain tidak menggunakan data transaksi toko utama.

## Cetak barcode produk — 29 November 2026

- Typecheck, lint, 46 tes domain/SQLite dan 13 tes JVM lulus. Build APK mandiri utama dan QA/test lulus.
- Tes mencakup jumlah 1–20, barcode aktual/fallback kode lama, konflik identitas, pencarian SQL persis (bukan wildcard), lebar barcode/quiet zone, piksel hitam-putih, raster ESC/POS dan timeout batch.
- UI diuji pada emulator API 33 terpisah dengan data contoh: buka cetak dari produk, preview nama/harga/CODE128, tolak jumlah 21, terima jumlah 2, dan tangani Bluetooth mati. Penjualan Rp55.000 serta kasbon Rp20.000 tetap sama. Tidak ada pengiriman ke printer atau perubahan data toko utama.
- Screenshot: [label barcode](design/product-barcode-print.png). Pemeriksaan visual lulus.
- Printer fisik, keterbacaan hasil kertas dengan scanner/kamera, cetak sebagian dan kompatibilitas model belum diuji. Timeout struk tetap 20 detik; label 22–60 detik.

## Cetak beberapa produk

Typecheck, lint dan 47 tes domain/SQLite lulus. Regresi batch memeriksa urutan/jumlah, data produk tidak berubah, pilihan kosong/duplikat, jumlah tidak valid dan batas total 100 label. Build APK utama dan QA mandiri lulus. UI menggunakan pemilih produk dengan pencarian serta jumlah terpisah; pengiriman berurutan berhenti saat gagal. Emulator tidak terhubung pada sesi ini, sehingga UI batch dan printer fisik belum diuji.

## Penguatan pengiriman printer portabel — 30 November 2026

Pengguna melaporkan S85 kadang memotong struk dan mencetak karakter acak tanpa error aplikasi, termasuk setelah restart. Gejala fisik belum dapat direproduksi di lingkungan agent. Mitigasi pengiriman: paket Bluetooth maksimal 256 byte dengan jeda 30 ms, raster per 24 baris, flush tiap paket dan tunggu 500 ms sebelum menutup koneksi. Timeout menjadi batas tanpa progres (struk 20 detik; label 22–60 detik), bukan batas total pekerjaan. Nilai pacing merupakan titik awal konservatif, bukan spesifikasi buffer S85 yang terverifikasi.

Tes JVM mencakup keutuhan urutan byte raster panjang, batas paket/jeda, dan kegagalan parsial yang menghentikan sisa kiriman tanpa retry otomatis. Keberhasilan write/flush tetap bukan konfirmasi hasil kertas. Uji ulang wajib pada S85: struk pendek/panjang beberapa kali, lalu putus koneksi di tengah cetak; periksa kertas sebelum cetak ulang dari Riwayat. Tidak ada perubahan database/keuangan.

## Versi APK otomatis

Android membaca versi aplikasi dari package.json (`1.0.0`). Skrip build utama/QA mengalokasikan nomor build dari android/build-version.json dan meneruskannya ke Gradle agar stabil sepanjang build. Lock mencegah reservasi bersamaan; build gagal tetap menghabiskan nomor. Typecheck, lint, dan 48 tes domain/SQLite/helper lulus. Tes helper memeriksa kenaikan berurutan, nomor tidak valid/batas Android, lock dan cleanup. Build pertama menemukan kesalahan sintaks konfigurasi Gradle; diperbaiki sebelum build ulang.
