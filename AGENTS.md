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


## Aturan presentasi layar dan modal

- Gunakan `src/shared/ui/Sheet.tsx` (`Sheet`) untuk form tambah/edit, detail, pemilih pelanggan/kategori/printer, scan, suara, produk custom, dan pilihan sumber foto. Default berupa bottom sheet; jangan membuat modal form tengah atau modal native terpisah untuk alur ini.
- Tinggi bottom sheet mengikuti konten dengan maksimum 85% tinggi layar yang tersedia. Konten panjang harus dapat digulir dan tetap dapat dipakai saat keyboard terbuka. Gunakan pengukuran `Page`/list dari komponen bersama; tinggi eksplisit hanya untuk susunan khusus yang tidak dapat diukur langsung dan tetap dibatasi 85%.
- Backdrop bottom sheet harus mengisi layar dan tetap diam, di luar panel serta area penyesuaian keyboard. Gunakan animasi hanya pada panel; jangan memakai animasi slide pada `Modal` transparan karena backdrop ikut bergeser. Hormati pengaturan kurangi gerakan perangkat.
- Bottom sheet memakai handle dan sudut atas membulat, tanpa ikon X. Ketuk area luar atau tombol kembali Android menutup sheet. Saat operasi penyimpanan/perangkat berjalan, teruskan `busy` agar penutupan dikunci; jangan menghilangkan pembatalan sesi suara melalui handler khususnya.
- Konfirmasi destruktif/berdampak (hapus, kosongkan keranjang, pembatalan transaksi/pembayaran, restore) tetap dialog tengah melalui `Dialog`/`ConfirmationDialog`/`AppAlert`. Pertahankan isi konfirmasi, validasi, callback, dan pencegahan aksi ganda. Pesan informasi/error singkat dapat memakai dialog tengah.
- Pembayaran dan laporan yang memerlukan ruang luas berupa halaman penuh. Untuk workflow yang memakai `Sheet`, gunakan `payment` atau `fullScreen` secara eksplisit; jangan mengubah alur panjang menjadi bottom sheet semata-mata demi seragam.
- Pertahankan komponen dan aturan ini untuk fitur baru. Keputusan visual tidak boleh mengubah perhitungan uang, checkout, kasbon, reversal, backup/restore, atau data/PIN perangkat.


## Keterbacaan kode dan pre-commit

- Keterbacaan developer lebih penting daripada jumlah baris. Jangan memadatkan JSX, state, handler, atau aturan bisnis menjadi satu baris demi menghemat token. Penghematan token berlaku pada komunikasi dan pembacaan, bukan format source.
- Prettier (`.prettierrc.json`) adalah sumber format TS/TSX/JS/JSON: indentasi 2 spasi, single quote untuk JS/TS, semicolon, trailing comma, lebar acuan 100, LF. Jangan mengatur spasi secara manual untuk melawan formatter.
- ESLint wajib: satu deklarasi variabel per statement, blok `if`/loop memakai kurung kurawal, perbandingan strict, dan import tipe yang jelas. Hindari ternary bertingkat untuk keputusan bisnis; gunakan nama variabel atau helper yang menjelaskan maksud.
- Satu komponen utama/form/sheet per file dengan nama sesuai tanggung jawab, `Props` bernama, dan tipe callback eksplisit. Helper kecil yang hanya dipakai komponen itu boleh tetap lokal. Style besar dipisahkan ke file `*.styles.ts` di sebelah komponennya.
- Struktur tetap `src/feature/<fitur>/{data,domain,ui}`. Komponen bersama di `src/shared/ui/<NamaKomponen>.tsx`, style bersama di `styles.ts`, token di `theme.ts`. Import dari pemilik kode langsung; jangan menghidupkan kembali barrel `shared.tsx` atau file penampung banyak form.
- Refactor keterbacaan tidak boleh mengubah kontrak bisnis, nominal, checkout, kasbon, reversal, backup/restore, maupun data/PIN. Pisahkan perubahan perilaku dari pemindahan/format kode.
- Gunakan `npm ci` untuk setup; script `prepare` mengaktifkan Husky. Jangan menimpa hooksPath lain tanpa memeriksa konfigurasi yang sudah ada. Dependency baru harus exact version dan lockfile ikut diperbarui.
- Sebelum commit, Husky menjalankan `npm run precommit`: lint-staged memformat dan memperbaiki lint hanya pada file staged, lalu typecheck. Task berurutan dan perubahan unstaged disembunyikan sementara agar tidak ikut commit; mekanisme backup/restore lint-staged harus tetap aktif.
- Jangan memakai `git add .`, `--no-stash`, atau menonaktifkan hook untuk melewati kegagalan. Periksa perubahan formatter pada staging sebelum mengulang commit. Refactor perpindahan file harus di-stage lengkap agar import pada snapshot commit tetap konsisten.
- Perintah manual: `npm run format`, `npm run lint:fix`, `npm run check`. Hook tidak menjalankan tes aplikasi, build Android, pemasangan APK, screenshot, atau akses perangkat. Pemeriksaan tersebut tetap mengikuti scope dan instruksi pengguna.
- Petunjuk developer dan batas otomatisasi ada di `docs/DEVELOPMENT.md`. Typecheck/lint/format tidak menggantikan pengujian perilaku atau validasi perangkat.


## Tema warna aplikasi

- Warna primary disimpan sebagai setting `primaryColor`. `primaryInk`, `lavender`, dan aksen lembut diturunkan otomatis melalui `src/shared/domain/appTheme.ts`; jangan menyimpan nilai turunan terpisah.
- Komponen React mengambil `colors` dan `ui` dari `useTheme()`. Warna tema tidak boleh dibaca sebagai snapshot global pada StyleSheet. Gunakan hook style berbasis tema dan memoization untuk style besar.
- Jangan hardcode warna brand pada tombol, ikon aktif, tab, grafik utama, atau ilustrasi. Warna semantik sukses/kasbon/hapus dan pembeda kategori/metode pembayaran tetap terpisah.
- Terapkan tema lewat context, tanpa mengganti key atau me-remount shell aplikasi. Perubahan warna tidak boleh mengosongkan keranjang, form, atau sesi PIN.
- Validasi kode HEX dan kontras tulisan putih sebelum simpan. Setting invalid dari backup lama/korrup kembali ke default; muat ulang tema setelah restore berhasil. Pencetakan struk/barcode tetap monokrom.
