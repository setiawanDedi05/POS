# Kebutuhan POS Android

Status: rancangan disetujui; implementasi dimulai pada 29 November 2026. Koreksi stack: React Native CLI tanpa Expo.

## 1. Sasaran

POS retail/warung yang dapat beroperasi offline tanpa backend, untuk satu toko dan satu perangkat kasir aktif. SQLite menyimpan data lokal. Export/import mendukung pemindahan perangkat dan backup, bukan sinkronisasi perangkat yang bertransaksi bersamaan.

Antarmuka menggunakan Bahasa Indonesia, orientasi portrait, Rupiah tanpa pecahan desimal, dan tanggal lokal perangkat. Nama kerja proyek adalah POS; identitas paket dan branding belum ditetapkan untuk rilis.

## 2. Profil toko dan akses

- Profil toko memuat nama dan informasi yang diperlukan untuk struk.
- Satu peran pemilik/kasir, dengan PIN lokal saat membuka aplikasi.
- Tidak ada akun online, lupa PIN, reset email, atau PIN tambahan pada kasbon/pembatalan.
- Jika PIN terlupa, tidak ada pemulihan akses di aplikasi. Jangan mengklaim bahwa backup dapat membuka PIN. Penghapusan data aplikasi menghilangkan data lokal; backup terenkripsi yang masih tersedia tetap dapat dipulihkan melalui alur setup pada instalasi bersih.
- Penentuan durasi sesi dan penyimpanan PIN aman merupakan bagian rancangan teknis; hindari meminta PIN ulang saat setiap aksi kasir.

## 3. Katalog tanpa persediaan

- Kategori dan produk: kode unik, nama, kategori, barcode opsional, satuan, harga jual.
- Kategori awal retail: Umum, Sembako, Makanan Ringan, Makanan Instan, Minuman, Bumbu & Bahan Masak, Susu & Olahan, Roti & Kue, Makanan Beku, Perawatan Diri, Kebersihan Rumah, Kebutuhan Bayi, dan Alat Tulis. Kategori sendiri tetap dapat ditambahkan.
- Harga katalog, harga produk custom, dan nominal pembayaran ditampilkan dengan awalan Rp dan pemisah ribuan saat diketik, misalnya `Rp 15.000`. Nilai yang dihitung/disimpan tetap integer 15000. Angka negatif, desimal, tempelan ambigu, dan nominal di luar batas ditolak.
- Tidak ada fitur stok atau harga modal/laporan laba pada scope awal.
- Produk dapat diperbarui atau dinonaktifkan. Riwayat transaksi tetap memakai snapshot data saat penjualan.
- Scan barcode dengan kamera memilih produk katalog; produk yang tidak ditemukan dapat dibuat melalui alur produk custom.
- Form Produk menolak nama yang sama (abaikan huruf besar/kecil dan spasi di awal/akhir), kode, atau barcode yang sudah dipakai produk lain, termasuk produk nonaktif. Tampilkan pesan dan nonaktifkan Simpan produk. Produk lama dengan nama sama tetap dapat diubah tanpa mengganti nama. Alur produk custom tetap menawarkan memakai produk lama atau membuat produk berbeda. Kode unik menjadi identitas import; barcode nonkosong tidak boleh ambigu saat pemindaian.
- Katalog dan pemilih produk kasir dikelompokkan per kategori, dengan warna kategori yang konsisten serta label teks.
- Hapus produk meminta konfirmasi. Produk tanpa riwayat penjualan dihapus permanen; produk yang pernah terjual dinonaktifkan dan tetap tersedia melalui tampilan produk nonaktif. Riwayat, snapshot, dan saldo kasbon tidak berubah.

## 4. Kasir dan produk custom

- Pilih produk, ubah jumlah bilangan bulat positif, lihat subtotal, lalu selesaikan pembayaran.
- Produk custom wajib memiliki nama, harga lebih dari nol, dan jumlah pembelian.
- Saat transaksi berhasil, produk custom otomatis masuk katalog dengan kode otomatis dan kategori awal “Umum”, termasuk untuk transaksi kasbon.
- Pembatalan keranjang atau kegagalan checkout tidak menyimpan produk custom ke katalog.
- Saat nama produk custom diketik, cari nama/kode/barcode katalog secara langsung. Tampilkan maksimal 5 hasil, nama persis diutamakan, produk nonaktif diberi label dan tidak dapat dipilih. Memakai produk lama hanya membutuhkan jumlah yang valid dan memakai harga katalog. Jika nama persis sudah ada, tampilkan peringatan dan konfirmasi sebelum membuat produk berbeda. Jangan otomatis menimpa harga katalog.
- Checkout menyimpan produk baru, transaksi, pembayaran awal, dan kasbon dalam satu transaksi database. Ketukan ganda tidak menghasilkan penjualan ganda.
- Tidak ada diskon, pajak, atau biaya layanan pada versi pertama.

## 5. Pembayaran dan pelanggan

- Tunai: nominal uang diserahkan dan perhitungan kembalian.
- Transfer/QRIS: nominal dicatat setelah konfirmasi manual kasir; tidak ada integrasi verifikasi pembayaran.
- Penjualan lunas tidak wajib memilih pelanggan.
- Kasbon wajib memilih pelanggan. Data pelanggan cukup nama dengan ID internal unik; nomor HP tidak diwajibkan atau ditambahkan sebagai syarat.
- Nama pelanggan sama memunculkan pilihan memakai pelanggan lama atau membuat pelanggan berbeda. Jangan menggabungkan saldo berdasarkan nama.

## 6. Kasbon

- Seluruh total belanja atau sisanya setelah pembayaran sebagian dapat menjadi kasbon.
- Tanpa bunga, batas kredit otomatis, jatuh tempo wajib, atau PIN tambahan.
- Tampilkan saldo utang pelanggan sebelum kasbon berikutnya dicatat.
- Menu pelanggan menampilkan transaksi kasbon, sisa per transaksi, saldo keseluruhan, dan riwayat pembayaran.
- Pembayaran kasbon dapat sebagian/lunas melalui tunai, transfer, atau QRIS manual; nominal harus positif dan tidak melebihi saldo utang.
- Pembayaran dialokasikan otomatis ke utang paling lama, dengan urutan yang konsisten jika waktunya sama.
- Simpan tanggal, nominal, metode, dan catatan opsional untuk setiap pembayaran.

## 7. Riwayat dan koreksi

- Transaksi selesai dan pembayaran kasbon tidak dapat diedit atau dihapus langsung.
- Pembatalan memerlukan alasan, tanpa PIN tambahan, dan tetap terlihat pada riwayat.
- Pembatalan pembayaran kasbon membalik alokasi pembayaran dan membuka kembali saldo terkait secara atomik.
- Pembatalan penjualan dilakukan utuh. Alur menampilkan uang yang telah diterima, pengembalian yang perlu dicatat secara manual, dan penghapusan sisa piutang transaksi tersebut.
- Pembatalan penjualan yang sudah menerima cicilan harus menyesuaikan uang dan piutang dalam satu alur. Pembayaran yang juga melunasi transaksi lain tetap memiliki jejak dan bagian untuk transaksi lain tetap berlaku.
- Aplikasi hanya mencatat pengembalian; transfer/QRIS tidak dikembalikan otomatis melalui penyedia.
- Pembatalan/reversal berulang tidak boleh menggandakan penyesuaian. Pembayaran yang sebagian sudah dikembalikan perlu diarahkan ke alur koreksi yang memperhitungkan pengembalian tersebut.

## 8. Laporan

- Filter rentang tanggal lokal dan export CSV. Pilihan cepat Hari ini, Minggu ini (Senin sampai hari ini), dan Bulan ini (tanggal 1 sampai hari ini).
- Ringkasan donat membagi penjualan tercatat menjadi pembayaran awal Tunai, Transfer, QRIS, dan kasbon awal; tampilkan nominal, persentase, jumlah transaksi, dan keadaan tanpa data. Pembagian memakai snapshot awal, bukan pelunasan berikutnya. Penjualan yang kemudian dibatalkan tetap masuk penjualan tercatat; pembatalan/pengembalian dilaporkan terpisah.
- Pisahkan penjualan, penerimaan pembayaran, pengembalian uang, pembatalan, dan saldo kasbon per pelanggan.
- Pelunasan kasbon merupakan penerimaan uang, bukan penjualan baru.
- Contoh: belanja Rp100.000, dibayar Rp40.000 → penjualan Rp100.000, penerimaan Rp40.000, tambahan piutang Rp60.000. Pelunasan Rp60.000 berikutnya hanya menambah penerimaan dan mengurangi piutang.
- Pembatalan ditampilkan pada tanggal pembatalan dan ditautkan ke transaksi asal, sehingga laporan historis tidak berubah diam-diam.
- CSV laporan memuat detail penjualan, penerimaan, pembatalan, dan saldo kasbon sesuai jenis laporan yang dipilih.

## 9. Struk dan printer

- Struk dapat dibagikan sebagai gambar/PDF dan dicetak melalui Bluetooth.
- Target awal: printer thermal portabel 58 mm, Bluetooth Classic, ESC/POS. Model belum tersedia; kompatibilitas belum terverifikasi.
- Struk kasbon menampilkan total belanja, pembayaran saat penjualan, dan sisa utang transaksi saat itu. Riwayat pembayaran berikutnya ditampilkan terpisah agar struk asal tetap konsisten.
- Transaksi harus tersimpan sebelum proses cetak. Putus koneksi, penolakan izin, atau masalah printer tidak mengubah status transaksi.
- Cetak ulang tersedia di riwayat dan diberi penanda “SALINAN”. Jangan membuat transaksi baru saat mencetak ulang.
- Sukses mengirim byte tidak boleh ditampilkan sebagai bukti kertas benar-benar keluar jika printer tidak memberikan konfirmasi tersebut.

## 10. Export/import

### Backup lengkap

- Memuat profil/pengaturan toko, kategori, produk, pelanggan, transaksi, pembayaran, alokasi kasbon, pembatalan, dan versi skema.
- Dienkripsi dengan kata sandi backup tersendiri, terpisah dari PIN. Kata sandi tidak dapat dipulihkan jika lupa.
- Pengguna memilih lokasi file. File dalam penyimpanan privat aplikasi saja tidak cukup untuk melindungi dari uninstall atau kehilangan perangkat.
- Tampilkan tanggal backup terakhir dan pengingat backup harian tanpa mewajibkan layanan backend atau unggahan cloud.

### Restore

- Validasi format, integritas, kata sandi, versi, dan konsistensi isi sebelum mengubah database aktif.
- Tampilkan ringkasan dan konfirmasi bahwa seluruh data akan diganti.
- Buat backup terenkripsi data lama terlebih dahulu, dengan kata sandi dan lokasi yang dipilih pengguna; jika gagal, jangan lanjutkan restore.
- Restore pada instalasi bersih tidak perlu mencadangkan database kosong.
- Jangan gabungkan dua database. Jangan menimpa PIN lokal dari backup; perangkat yang sudah disetup mempertahankan PIN, instalasi bersih menyiapkan PIN baru.
- Kegagalan restore harus menyisakan database lama yang dapat digunakan.

### CSV produk

- Sediakan template dan export katalog agar format mudah digunakan ulang.
- Kolom minimal: kode_produk, nama, kategori, barcode, satuan, harga_jual.
- Kode sama memperbarui produk; kode baru menambah produk; produk yang tidak tercantum tetap dipertahankan.
- Pratinjau jumlah tambah/perbarui dan kesalahan per baris. Seluruh import ditolak bila ada baris tidak valid; jangan menyimpan sebagian.
- Jangan mengubah snapshot transaksi lama atau menciptakan transaksi/kasbon melalui import produk.

## 11. Di luar scope awal

Backend, sinkronisasi, banyak kasir aktif bersama, akun online, stok, supplier, pembelian, harga modal/laba, diskon, pajak, biaya layanan, retur sebagian, integrasi pembayaran otomatis, bunga/limit/jatuh tempo kasbon, dan dukungan universal semua printer.

## 12. Kriteria penerimaan utama

1. Penjualan tunai, manual non-tunai, dan kasbon dapat dicatat tanpa internet; restart tidak menghilangkan data.
2. Produk custom masuk katalog tepat sekali setelah checkout berhasil; checkout gagal atau keranjang dibatalkan tidak meninggalkan produk baru.
3. Dua pelanggan dengan nama sama memiliki saldo terpisah.
4. Pembayaran kasbon melunasi utang tertua dan tidak menambah penjualan.
5. Pembatalan mempertahankan jejak serta menyeimbangkan uang dan piutang, termasuk cicilan yang melintasi beberapa transaksi.
6. Printer gagal tidak mengubah status penjualan; cetak ulang tidak menggandakan transaksi.
7. Backup dapat dipulihkan pada instalasi bersih; kata sandi salah, file rusak, dan versi tidak didukung tidak merusak data aktif.
8. CSV tidak valid tidak mengubah katalog; CSV valid memperbarui berdasarkan kode unik tanpa mengubah riwayat.
9. Tidak ada menu atau aturan persediaan, diskon, pajak, dan biaya layanan.

### Penajaman katalog dan satuan

- Kategori awal mencakup Rokok. Kode produk baru otomatis dari singkatan kategori dan produk, contoh `RKK-SMPR`; benturan memakai suffix unik. Produk lama mempertahankan identitasnya.
- Satuan memiliki pilihan retail yang bisa dicari seperti kategori; kasir dapat mengetik satuan sendiri. Produk custom juga dapat memilih kategori/satuan dan menyimpannya bersama checkout berhasil.
- Barcode otomatis mengikuti kode produk final dan tersedia sebagai visual CODE128. Barcode kemasan dapat diisi manual; ini tidak mengganti kode produk.

## Cetak barcode produk

Katalog menyediakan cetak label produk berisi nama, harga/satuan, CODE128 serta nilai barcode. Jumlah 1–20 per pengiriman. Gunakan barcode tersimpan atau kode produk untuk data lama tanpa barcode. Konflik identitas dan barcode yang tidak cukup lebar pada printer ditolak. Target thermal 58 mm/384 dot Bluetooth Classic SPP ESC/POS, mengikuti pairing Android. Cetak tidak mengubah katalog, transaksi maupun kasbon. Kegagalan dapat menghasilkan cetak sebagian; pengguna memeriksa kertas sebelum mengulang. Dukungan model dan keterbacaan fisik perlu pengujian perangkat.

Cetak beberapa produk tersedia melalui **Produk → Cetak barcode banyak produk**. Cari dan pilih produk, isi jumlah 1–20 per produk, maksimal total 100 label. Pencarian tidak menghapus pilihan. Semua label dan identitas barcode divalidasi sebelum pengiriman pertama. Produk dikirim berurutan; kegagalan menghentikan antrean dan menyebutkan produk serta jumlah label sebelumnya yang sudah dikirim. Periksa hasil sebagian sebelum mengulang. Pilihan/jumlah label tidak disimpan ke katalog atau transaksi.

### Penambahan produk melalui OCR

- Form tambah produk menyediakan scan kamera dan foto galeri dengan OCR offline.
- Kasir memilih baris teks sebagai nama dan nominal sebagai harga jual, lalu memeriksa atau mengedit form sebelum menyimpan.
- OCR tidak menyimpan produk otomatis, tidak menebak harga dari ukuran/berat, dan tidak mengubah katalog ketika scan dibatalkan.
- Kategori, satuan, kode otomatis, barcode, dan validasi duplikasi mengikuti form produk yang ada.
