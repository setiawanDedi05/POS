# Rancangan Teknis POS

Implementasi telah diotorisasi. Stack menggunakan React Native CLI tanpa Expo sesuai koreksi pengguna. Kompatibilitas printer fisik belum diuji.

## 1. Stack dan batas sistem

- React Native CLI 0.88.1 native Android, React 19.3.0, dan TypeScript strict; tanpa Expo.
- Pilih rilis stabil terbaru saat scaffold yang terbukti kompatibel dengan modul wajib. Jangan mengunci proyek ke nomor versi hanya berdasarkan catatan lama.
- SQLite adalah sumber data utama melalui `@op-engineering/op-sqlite`, dengan adapter sinkron untuk repository dan transaksi database.
- Kamera barcode menggunakan activity Android internal dengan CameraX 1.7.0 dan ML Kit barcode-scanning 17.3.0 bundled; tanpa unduhan model saat pertama digunakan. `CAMERA` diminta hanya pada alur scan.
- File picker/share masih tahap berikutnya. PIN/Keystore, kriptografi backup, dan Bluetooth printer menggunakan adapter native Android.
- Tanpa server, autentikasi online, analytics wajib, atau sinkronisasi. SQLite dan pencetakan harus bekerja dalam mode offline.
- Modul PIN, kriptografi backup, dan Bluetooth Classic menggunakan Kotlin di aplikasi Android, terdaftar langsung sebagai React Native package. Minimum Android API 26 untuk dukungan API native yang digunakan.

## 2. Pembagian kode yang direncanakan

```text
src/
  app/                 navigasi, bootstrap, PIN, dependency wiring
  ui/                  layar dan komponen UI yang sudah diimplementasikan
  features/            pengelompokan lanjutan bila diperlukan
    store/             profil toko
    catalog/           kategori, produk, CSV
    checkout/          keranjang, produk custom, pembayaran awal
    customers/         pelanggan dan kasbon
    history/           detail, pembatalan, cetak ulang
    reports/           laporan dan export
    backup/            backup dan restore
    settings/          konfigurasi printer dan aplikasi
  domain/              aturan uang, penjualan, pembayaran, reversal
  data/sqlite/         koneksi, migrasi, repository, unit of work
  adapters/            printer, file, kamera, secure storage, crypto
  shared/              komponen dan utilitas yang benar-benar digunakan bersama
```

UI tidak menjalankan SQL atau memanggil printer langsung. Use case bisnis menjalankan repository dalam transaksi database, lalu memanggil efek eksternal setelah commit bila diperlukan.

Implementasi UI saat ini ada di `src/ui/`: `PosApp`, `Catalog`, `Cashier`, `Customers`, `History`, dan komponen bersama. Keranjang dimiliki `PosApp` agar pindah tab tidak membuang draft. Rencana pengelompokan fitur di atas tidak mewajibkan membuat folder kosong atau memindahkan kode tanpa kebutuhan.

## 3. Model data awal

Semua ID stabil lintas backup. Nama bukan identitas. Nominal integer Rupiah dengan pemeriksaan rentang integer aman dan batas input; kuantitas integer positif. Timestamp UTC disertai konteks zona waktu lokal untuk pelaporan historis.

| Entitas | Data penting |
|---|---|
| store_settings | Profil toko, preferensi tampilan; satu toko |
| categories | ID, nama; kategori awal Umum |
| products | ID, kode unik, nama, kategori, barcode opsional, satuan, harga jual, status aktif |
| customers | ID, nama, status aktif; nama tidak unik |
| sales | ID, nomor struk, checkout key unik, pelanggan opsional, total, waktu, status |
| sale_items | Penjualan, referensi produk, snapshot kode/nama/satuan/harga, jumlah, subtotal |
| payments | ID, pelanggan bila relevan, metode, nominal diterapkan, uang tunai diserahkan/kembalian bila relevan, waktu, catatan |
| payment_allocations | Pembayaran, penjualan, nominal alokasi |
| reversals | Jenis koreksi, referensi asal, alasan, waktu, nominal terkait |
| reversal_allocations | Bagian alokasi pembayaran yang dibalik; hubungan ke alokasi asal |
| refunds | Pengembalian manual, penjualan/pembayaran terkait, nominal, metode, waktu, alasan |
| schema_migrations | Versi skema dan migrasi yang sudah diterapkan |

Struktur tabel final boleh disederhanakan selama seluruh invariant dan jejak koreksi terjaga. Jangan menambahkan tabel inventory. PIN dan material secret perangkat disimpan di secure storage, di luar backup data bisnis.

Saldo piutang diturunkan dari penjualan aktif dikurangi alokasi pembayaran aktif. Cache saldo hanya boleh ditambahkan jika dibutuhkan dan dapat direkonsiliasi; jangan menjadikannya angka yang diedit mandiri.

## 4. Invariant keuangan

- Total penjualan = jumlah subtotal item, tanpa diskon/pajak/biaya.
- Nominal pembayaran yang diterapkan tidak melebihi tagihan terkait. Untuk tunai, uang diserahkan boleh lebih besar; selisih menjadi kembalian dan bukan penerimaan penjualan.
- Penjualan lunas tidak memiliki sisa piutang; penjualan belum lunas wajib memiliki pelanggan.
- Pembayaran kasbon harus positif dan tidak melebihi saldo terbuka saat commit.
- Alokasi mengikuti waktu penjualan tertua, lalu ID sebagai pembeda urutan yang stabil.
- Sisa utang tidak negatif. Reversal dan refund tidak boleh melebihi bagian aktif yang belum dibalik/dikembalikan.
- Pembayaran kasbon dan pengembalian uang tidak menghasilkan penjualan baru.
- Operasi reversal memiliki kunci unik agar pengulangan aksi tidak menghasilkan koreksi ganda.

## 5. Alur atomik

### Checkout

1. Validasi keranjang, pelanggan bila kasbon, harga, jumlah, dan pembayaran.
2. Gunakan checkout key yang tetap sama untuk retry keranjang tersebut.
3. Dalam satu write transaction: selesaikan pilihan konflik nama custom, buat produk custom, simpan penjualan dan snapshot item, pembayaran awal serta alokasinya.
4. Commit dan kosongkan keranjang setelah keberhasilan diketahui. Jika hasil tidak pasti, cari checkout key sebelum retry.
5. Buat tampilan struk dari data tersimpan; cetak/share setelah commit. Error printer tidak mengubah data keuangan.

### Pembayaran kasbon

Dalam satu write transaction, baca ulang utang terbuka, validasi nominal, simpan pembayaran dan alokasi FIFO. Cegah submit ganda dengan operation key unik. Detail pelanggan dan laporan mengambil saldo dari hasil commit.

### Pembatalan

- Penjualan: hitung alokasi aktif dan dana yang telah diterima, minta alasan serta pencatatan pengembalian manual, lalu catat reversal/refund dan tutup piutang transaksi secara atomik.
- Jika satu pembayaran mencakup beberapa penjualan, balik hanya bagian penjualan yang dibatalkan; bagian lain tetap berlaku.
- Pembayaran kasbon: balik alokasi yang masih aktif dan catat pengembalian manual jika dana memang dikembalikan. Bila sudah ada refund parsial dari pembatalan penjualan, jangan membalik nilai tersebut kembali.
- Larang edit/delete record keuangan asal. UI menyediakan alur koreksi yang menampilkan dampaknya sebelum commit.

## 6. SQLite dan migrasi

- Aktifkan foreign keys pada koneksi, gunakan parameter query, constraint unik, dan indeks untuk kode/barcode, waktu penjualan, pelanggan, serta relasi alokasi.
- Serialisasi operasi tulis yang perlu konsistensi. Jangan memakai transaksi async yang tanpa sengaja mencakup query dari operasi lain.
- Migrasi berurutan dan terversi; uji upgrade dengan fixture data historis.
- Versi data 2 menambahkan kategori retail tanpa perubahan kolom. Snapshot bisnis versi 1 tetap dapat dimuat dan ditingkatkan dengan kategori awal; snapshot baru diekspor sebagai versi 2. Format envelope backup terenkripsi tetap versi 1.
- Gunakan API backup konsisten SQLite atau snapshot tervalidasi. Jangan menyalin file database aktif sembarangan saat WAL masih menyimpan perubahan.
- Tangani ruang penyimpanan habis dan error I/O tanpa melaporkan sukses palsu.

## 7. Backup, restore, dan CSV

### Format backup

Envelope versi 1 memuat snapshot logis seluruh tabel bisnis dalam JSON, dienkripsi memakai AES-256-GCM dan PBKDF2-HMAC-SHA256 600.000 iterasi melalui API kriptografi Android. Salt 16 byte dan nonce 12 byte dibuat acak untuk setiap file; header format diikat melalui authenticated additional data. Metadata sensitif berada dalam payload terenkripsi. Batas plaintext 16 MB; parameter perlu diuji performanya pada perangkat Android target.

Kata sandi backup diminta untuk operasi backup/restore; tidak disimpan atau ditulis ke log. Backup tidak membawa PIN, session, atau secret perangkat. Tanggal backup terakhir hanya diperbarui setelah file berhasil disimpan.

### Restore aman

1. Ambil file melalui pemilih dokumen, batasi ukuran dan periksa envelope.
2. Dekripsi snapshot ke memori, lalu muat ke SQLite staging privat; verifikasi integritas SQLite, foreign key, skema, dan invariant bisnis.
3. Versi lebih baru yang belum didukung ditolak; versi lama dimigrasikan di staging jika jalurnya tersedia.
4. Tampilkan ringkasan. Pada database berisi data, buat backup terenkripsi lama ke lokasi pilihan pengguna; kegagalan menghentikan restore.
5. Setelah validasi dan backup lama berhasil, hentikan aksi tulis lain. Ganti isi seluruh tabel bisnis dalam satu transaksi SQLite pada database aktif. Constraint atau error apa pun melakukan rollback; journal SQLite menangani interupsi proses tanpa menukar file database.
6. Periksa hasil commit dan hapus database staging privat dalam finally. Alur file/restore yang akan dihubungkan ke UI juga perlu membersihkan staging tertinggal akibat interupsi saat startup.

Repository menyediakan validasi dan penggantian tabel atomik. Pemilih file, pratinjau, backup data lama, dan orkestrasi restore ke UI masih perlu diimplementasikan; jangan mengklaim restore pengguna sudah selesai hanya karena repository tersedia.

### CSV

Parser mendukung UTF-8, quoting, koma/newline di nilai, dan pesan kesalahan per baris. Template memakai nama kolom pada requirements serta harga berupa digit Rupiah tanpa pemisah ribuan. Validasi kode/barcode duplikat, nominal, referensi kategori, dan field wajib sebelum commit satu batch. Export mengamankan nilai teks dari formula spreadsheet tanpa mengubah data asli; uji round-trip katalog.

## 8. Printer

Adapter printer memisahkan rendering struk, encoding ESC/POS, dan transport Bluetooth Classic. Konfigurasi awal untuk kertas 58 mm; jumlah karakter dan kemampuan gambar mengikuti model yang diuji.

Mulai dengan perangkat yang dipasangkan lewat pengaturan Android. Minta permission connect dan scan hanya jika alurnya memang memerlukan; sesuaikan permission legacy dengan versi Android. Jangan meminta izin lokasi secara umum tanpa kebutuhan discovery pada versi terkait.

Catatan percobaan cetak boleh menyimpan status pengiriman, tetapi status itu terpisah dari status penjualan. UI membedakan gagal terhubung, gagal mengirim, dan tidak adanya bukti cetak fisik. Cetak ulang mengambil snapshot struk dari transaksi tersimpan dan menambahkan SALINAN.

## 9. Bukti teknis dan keterbatasan

Referensi yang diperiksa saat perencanaan:

- React Native releases: https://github.com/react/react-native/releases dan https://reactnative.dev/releases/overview
- OP-SQLite: https://github.com/OP-Engineering/op-sqlite
- React Native CLI: https://reactnative.dev/docs/getting-started-without-a-framework
- Android Bluetooth Classic: https://developer.android.com/develop/connectivity/bluetooth/connect-bluetooth-devices
- CameraX: https://developer.android.com/jetpack/androidx/releases/camera
- ML Kit bundled barcode: https://developers.google.com/ml-kit/vision/barcode-scanning/android
- Android permissions: https://developer.android.com/develop/connectivity/bluetooth/bt-permissions
- ESC/POS: https://download4.epson.biz/sec_pubs/pos/reference_en/escpos/commands.html

Versi dan library final harus diverifikasi saat implementasi. Referensi ESC/POS tidak membuktikan kompatibilitas printer generik. Backup yang valid tidak melindungi transaksi setelah backup terakhir; tanpa backend tidak ada pemulihan jarak jauh atau sinkronisasi otomatis.
