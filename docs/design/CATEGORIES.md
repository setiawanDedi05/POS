# Kategori produk

Halaman Produk menyediakan pemilih kategori, pencarian kategori, dan Tambah kategori. Header kelompok memakai warna pastel stabil sesuai nama kategori. Pilihan Semua kategori mengembalikan seluruh kelompok. Pencarian produk dan pilihan produk nonaktif tetap berlaku bersama filter kategori.

Kategori dapat dibuat sebelum ada produk. Nama kosong dan nama yang sudah ada (tanpa membedakan huruf besar/kecil) ditolak pada form tambah kategori. Form produk baru mengikuti kategori yang sedang dipilih. Penyimpanan memakai tabel kategori yang sudah ada; tidak ada migrasi skema.

## Verifikasi 16 Desember 2026

- Typecheck, lint, dan 79 tes lulus, termasuk filter kategori serta persistensi kategori kosong dalam snapshot/restore.
- APK QA 1.1.0 build 24 dan APK utama mandiri 1.1.0 build 25 berhasil dibangun untuk arm64-v8a.
- Uji UI memakai emulator Vivo_v15 API 37, 411 dp dan 343 dp, dengan paket terpisah `com.posoffline.qatest.category`.
- Fixture: Toko Kategori QA, kategori Produk Lokal QA, Kopi Lokal QA Rp5.000, Rokok QA Rp20.000. Bukan data toko pengguna.
- Terverifikasi: penolakan nama kosong/duplikat, tambah kategori tanpa produk, pencarian kategori, pemilihan kategori, kategori awal form produk, filter kelompok, pencarian produk, Semua kategori, serta persistensi setelah Activity dimulai ulang saat density berubah.
- APK utama dan QA lama tidak dipasang atau diubah datanya. Perangkat fisik belum diuji.

## Screenshot emulator

- [Daftar kategori](category-picker.png)
- [Pencarian kategori](category-search.png)
- [Kategori baru tanpa produk](category-empty.png)
- [Kelompok warna berbeda](category-groups.png)
- [Halaman Produk 343 dp](category-compact.png)
- [Pencarian kategori 343 dp](category-search-compact.png)

## Lanjutan: kartu produk ringkas

Kartu kini menampilkan nama/harga pada baris utama dan kode/satuan di bawahnya. Tombol cetak barcode, ubah, dan hapus muncul setelah tekan lama. Hanya satu kartu menampilkan tombol; tekan lama lagi untuk menutupnya. Aktivasi aksesibilitas dapat membuka aksi yang sama. Pencarian dan perubahan filter menutup aksi yang terbuka.

Typecheck, lint, build QA 26 dan APK mandiri 1.1.0 build 27 lulus. Uji UI pada paket QA yang sama membuktikan buka/tutup aksi, hanya satu kartu terbuka, buka form ubah, buka pratinjau barcode, batal hapus, serta tampilan 411/343 dp. Tidak mengirim data ke printer atau menyimpan perubahan pada produk fixture saat uji aksi. TalkBack dan perangkat fisik belum diuji.

Screenshot kategori sebelumnya mendokumentasikan tahap sebelum peringkasan kartu. Tampilan kartu terbaru:

- [Kartu normal 411 dp](product-cards-compact.png)
- [Aksi setelah tekan lama 411 dp](product-card-longpress.png)
- [Kartu normal 343 dp](product-cards-343.png)
- [Aksi setelah tekan lama 343 dp](product-card-longpress-343.png)
