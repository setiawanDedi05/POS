# Desain POS

Desain aktif menggunakan permukaan netral dan aksen hijau tua. Token dan aturan ada di [DESIGN.md](DESIGN.md), arah perubahan ada di [REFINEMENT.md](REFINEMENT.md).

## Verifikasi perapian — 15 Desember 2026

- `npm run typecheck`, `npm run lint`, `npm test` (72 tes), dan `npm run bundle:android` lulus.
- APK mandiri QA build 16 (1.0.2) berhasil dibangun dengan arsitektur arm64-v8a dan suffix `.qatest.design`.
- Emulator Vivo_v15 Android API 37: 1080×2340 px, density 420 (411 dp) dan 504 (343 dp), font scale bawaan. Screenshot berikut berasal dari paket terpisah `com.posoffline.qatest.design`, memakai fixture Toko Senja, Kopi susu Rp15.000, Budi Santoso, dan satu transaksi tunai dummy Rp15.000.
- Produk ditambah melalui form; pemilih produk, perubahan jumlah, ringkasan pembayaran, penyimpanan transaksi, navigasi riwayat, daftar pelanggan, serta buka/tutup grafik diperiksa melalui UI. Pemeriksaan 411 dp sempat memakai keranjang 2 barang Rp30.000; setelah Activity restart, pemeriksaan 343 dp memakai 1 barang Rp15.000.
- Aplikasi utama, QA lama, dan perangkat fisik tidak dipasang atau diubah. Regresi uang, checkout, kasbon, reversal, import, restore, dan pembentukan struk tercakup suite tes. Operasi backup/restore dan cetak/share tidak dijalankan lewat UI pada pemeriksaan desain ini. Suara/kamera fisik, font besar, dark theme, dan seluruh kombinasi data panjang belum diverifikasi.

| Layar | Normal | 343 dp |
|---|---|---|
| Beranda | [Screenshot](refined-dashboard.png) | [Screenshot](refined-compact-dashboard.png) |
| Kasir | [Screenshot](refined-cashier.png) | [Screenshot](refined-compact-cashier.png) |
| Pembayaran | [Screenshot](refined-payment.png) | [Atas](refined-compact-payment.png), [aksi simpan](refined-compact-payment-bottom.png) |
| Produk | [Screenshot](refined-catalog.png) | [Screenshot](refined-compact-catalog.png) |
| Form produk | [Screenshot](refined-product-form.png) | [Form](refined-compact-product-form.png), [switch & simpan](refined-compact-product-switch.png) |
| Pengelolaan file/cetak | [Screenshot](refined-manage.png) | — |
| Pelanggan | — | [Screenshot](refined-compact-customers.png) |
| Riwayat/detail | — | [Daftar](refined-compact-history.png), [detail](refined-compact-sale.png) |
| Laporan | [Atas](refined-reports.png), [rincian](refined-reports-detail.png), [grafik](refined-charts.png) | [Screenshot](refined-compact-reports.png) |
| Setup/PIN | [Setup](refined-setup.png) | [PIN](refined-compact-login.png) |

Pemeriksaan akhir independen: **ship untuk scope perapian UI**, berdasarkan diff dan screenshot emulator. Tidak ada temuan material tersisa; bukan verifikasi perangkat fisik.

## Arsip sebelum perapian

Bagian berikut mendokumentasikan tampilan lama. Hasil validasi dan screenshot di bagian ini berasal dari implementasi sebelumnya.

### Claymorphism POS

Tema menggunakan lavender, mint, dan peach dengan bentuk membulat, sorotan putih, bayangan luar lembut, dan bayangan inset. Tampilan memakai komponen native React Native serta ikon SVG lokal, tanpa gambar/font jaringan.

## Token utama

| Peran | Warna |
|---|---|
| Latar | `#F2EDF6` |
| Kartu | `#FCF9FF` |
| Aksi utama | `#7052AA` |
| Teks utama | `#352C46` |
| Lavender | `#E9DDF7` |
| Mint | `#DDF0E7` |
| Peach | `#FBE6D8` |
| Pembatalan/error | `#A43D59` |

Token dan bayangan ada di `src/shared/ui/theme.ts`; komponen bersama ada di `src/shared/ui/`; ikon 24×24 menggunakan ketebalan garis konsisten di `src/shared/ui/Icon.tsx`. Native dialog/scanner dan ikon launcher mengikuti palet yang sama. Inset shadow tampil pada Android 10+; perangkat lama memakai warna, border membulat, dan elevation sebagai fallback.

## Cakupan

- Login/setup: ilustrasi toko dari ikon lokal, form recessed, dan tombol utama clay.
- Dashboard: penjualan hari ini, pengingat backup ringkas, kasbon, serta jumlah produk/pelanggan.
- Navigasi: enam tab dengan ikon, status terpilih, dan badge keranjang. Header memakai tombol pengaturan/kunci dengan label aksesibilitas.
- Kasir: pemilihan produk, scan/custom, kontrol jumlah dan hapus, serta panel total/pembayaran tetap di bawah.
- Katalog, pelanggan, riwayat, laporan, pengaturan, dan modal memakai komponen yang sama. Kategori/satuan memiliki tombol pilihan dengan chevron.
- Metode pembayaran dibedakan dengan ikon dompet, kartu, dan QR. Status tetap memakai teks, selain warna.
- Tombol utama setinggi minimal 50 dp; tombol ikon berukuran 48×48 dp. Input mempertahankan label, aksesibilitas, validasi, dan format integer Rupiah.
- Barcode tetap hitam di atas putih; rendering struk PDF/gambar/thermal tidak diwarnai tema antarmuka.

## Pratinjau emulator

**Semua screenshot memakai fixture Toko Senja pada paket test `com.posoffline.qatest`. Nominal dan nama contoh bukan data toko pengguna.** Tidak ada fixture yang dimasukkan ke aplikasi utama.

- [Login](clay-login.png)
- [Dashboard](clay-dashboard.png)
- [Kasir kosong](clay-cashier-empty.png)
- [Keranjang](clay-cashier.png)
- [Pembayaran](clay-payment.png)
- [Katalog](clay-catalog.png)
- [Pelanggan](clay-customers.png)
- [Riwayat](clay-history.png)
- [Laporan](clay-reports.png)
- [Pengaturan](clay-settings.png)
- [Form produk](clay-product-form.png)
- [Pratinjau barcode](clay-product-barcode.png)
- [Scanner native](clay-scanner.png)
- [Layar kecil 343 dp](clay-compact.png)

Regresi perhitungan transaksi tetap diuji oleh suite domain/SQLite. Pemeriksaan visual dilakukan di emulator; fallback tampilan pada HP Android lama belum diperiksa secara fisik.


Pemeriksaan akhir: 40 tes domain/SQLite dan 9 tes JVM lulus, typecheck/lint serta build APK mandiri lulus. GUI diperiksa pada emulator Android API 33, lebar normal sekitar 411 dp dan lebar kecil sekitar 343 dp. Label navigasi/tombol kasir yang sempat membungkus satu huruf diperbaiki dengan penyesuaian ukuran teks; kontrol tetap mempertahankan area sentuhnya. Pemilih kategori/satuan, format harga 1.234.567, CODE128 RKK-PRDK, scanner/cancel, jumlah keranjang, dan kembalian Rp3.000 terverifikasi. Tidak ada draft transaksi yang disimpan saat pemeriksaan desain.

APK utama dan varian test yang sebelumnya terpasang di Vivo_v15 diperbarui melalui install `-r`, tanpa reset data/PIN. Varian lama yang memakai Metro juga menerima library SVG native agar tidak terjadi ketidaksesuaian antara JavaScript baru dan APK lama. Aplikasi utama dibuka kembali pada layar PIN; PIN pengguna tidak dibaca atau diisi oleh agent.
