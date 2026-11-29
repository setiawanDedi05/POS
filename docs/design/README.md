# Claymorphism POS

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

Token dan bayangan ada di `src/ui/theme.ts`; komponen bersama ada di `src/ui/shared.tsx`; ikon 24×24 menggunakan ketebalan garis konsisten di `src/ui/Icon.tsx`. Native dialog/scanner dan ikon launcher mengikuti palet yang sama. Inset shadow tampil pada Android 10+; perangkat lama memakai warna, border membulat, dan elevation sebagai fallback.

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
