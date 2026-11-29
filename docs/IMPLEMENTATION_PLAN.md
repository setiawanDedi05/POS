# Rencana Implementasi

Status: fitur aplikasi fase 1–6 sudah diimplementasikan menggunakan React Native CLI tanpa Expo, termasuk backup/restore, CSV, struk/share dan adapter printer. Validasi otomatis serta perjalanan emulator tersedia; pengujian printer/barcode fisik dan handoff produksi masih memerlukan perangkat/otorisasi tersendiri. Bagian lama di bawah adalah catatan perkembangan; hasil terbaru ada di bagian paling akhir dan docs/VALIDATION.md.

## Fase 1 — Validasi stack dan scaffold Android

- Periksa React Native stabil terbaru, persyaratan Node/JDK/Android SDK, dan kompatibilitas modul SQLite, secure storage, kriptografi, kamera, file, serta printer.
- Catat matriks versi dan alasan pemilihan. Jika versi terbaru tidak kompatibel, paparkan bukti dan pilihan sebelum menurunkan versi utama yang sudah menjadi kebutuhan.
- Buat proyek native Android TypeScript, lockfile, navigasi, tema ringan, format Rupiah, serta skrip typecheck/lint/test/build yang benar-benar tersedia.
- Tetapkan Android minimum berdasarkan dukungan stack; dokumentasikan sebelum menetapkan konfigurasi rilis. Gunakan identitas development sampai branding/package rilis ditetapkan.
- Validasi build debug, startup offline, dan portrait pada emulator/perangkat yang tersedia.

Selesai jika proyek dapat dibangun dan dibuka, versi tercatat, serta pemeriksaan dasar lulus. Jangan klaim printer sudah didukung pada fase ini.

## Fase 2 — Penyimpanan dan keamanan akses

- Bangun skema, migrasi, repository, transaksi tulis, dan constraint.
- Profil toko, setup PIN lokal, pembuka aplikasi, penyimpanan PIN aman; tanpa fitur lupa PIN.
- Tambahkan format uang integer, tanggal lokal, dan fondasi operation key idempoten.
- Uji migrasi, persistensi setelah restart, constraint, rollback, dan kegagalan penulisan.

Selesai jika data bertahan setelah restart dan operasi gagal tidak meninggalkan data parsial.

## Fase 3 — Katalog, pelanggan, dan kasir

- Kategori, produk tanpa persediaan, penonaktifan, daftar pelanggan berbasis nama/ID.
- Keranjang, scan barcode kamera, dan produk custom.
- Checkout tunai, transfer/QRIS manual, kasbon penuh/sebagian, snapshot item, produk custom otomatis masuk katalog.
- Uji nama produk/pelanggan sama, ketukan ganda, checkout rollback, kembalian, harga/kuantitas tidak valid, dan pemisahan saldo pelanggan.

Selesai jika penjualan offline berhasil, kasbon benar, serta produk custom hanya tersimpan setelah commit. Tidak ada menu stok/diskon/pajak/biaya layanan.

## Fase 4 — Kasbon, koreksi, dan laporan

- Detail pelanggan, saldo kasbon, pembayaran FIFO sebagian/lunas, riwayat pembayaran.
- Riwayat penjualan, pembatalan dengan alasan, reversal dan pencatatan pengembalian manual.
- Laporan terpisah penjualan/penerimaan/pengembalian/piutang dan filter tanggal lokal.
- Uji pembayaran lintas beberapa utang, nominal berlebih, pembatalan sebelum/sesudah cicilan, pembatalan pembayaran, refund parsial yang sudah tercatat, reversal ganda, serta tanggal berbeda antara penjualan dan pembayaran/pembatalan.

Selesai jika seluruh alur keuangan dapat direkonsiliasi dan pembayaran kasbon tidak menggandakan penjualan.

## Fase 5 — CSV, backup, dan restore

- Template/export/import produk CSV, pratinjau dan validasi semua baris, export laporan.
- Backup lengkap terenkripsi ke lokasi pilihan, tanggal backup terakhir dan pengingat harian di aplikasi.
- Restore staging, ringkasan, backup data lama, penggantian isi tabel dalam satu transaksi SQLite dan recovery saat interupsi.
- Uji round-trip dengan produk custom, nama pelanggan sama, cicilan lintas transaksi, dan pembatalan.
- Uji kata sandi salah, file rusak/terpotong, versi skema tidak didukung, penyimpanan penuh, izin file ditolak, penutupan aplikasi saat restore, dan restore pada instalasi bersih.
- Pastikan PIN/secret tidak diekspor dan file plaintext sementara dibersihkan.

Selesai jika backup yang dipulihkan mempertahankan relasi dan saldo; file/import tidak valid tidak mengubah data aktif.

## Fase 6 — Struk dan thermal Bluetooth

- Render struk gambar/PDF dan share, termasuk rincian kasbon saat penjualan.
- Implementasikan adapter printer berdasarkan modul yang sudah diverifikasi, koneksi printer paired, dan permission sesuai Android target.
- Validasi pada printer fisik 58 mm Bluetooth Classic ESC/POS. Catat model, firmware bila tersedia, perangkat Android, encoding, dan hasil cetak.
- Uji nama panjang, angka besar, struk kasbon, SALINAN, izin ditolak, printer mati, putus koneksi, dan cetak ulang dari riwayat.
- Pastikan printer gagal tidak mengubah status atau menggandakan penjualan.

Selesai jika sharing teruji dan printer fisik berhasil mencetak. Jika printer belum tersedia, tandai pengujian printer fisik sebagai belum selesai, bukan lulus berdasarkan mock.

## Fase 7 — Validasi menyeluruh dan handoff

- Jalankan typecheck, lint, unit/integration test terkait, dan build Android menggunakan skrip nyata proyek.
- Jalankan perjalanan manual: setup toko/PIN → produk → tunai → kasbon sebagian → pelunasan → pembatalan → laporan → backup → restore → riwayat/cetak ulang.
- Verifikasi mode offline, restart, layar kecil, pesan kesalahan Bahasa Indonesia, serta tidak adanya fitur di luar scope.
- Buat panduan menjalankan aplikasi, prosedur backup/restore, batas kompatibilitas printer, dan daftar hasil pengujian dengan bukti.
- Bedakan build lokal dari distribusi rilis. Signing produksi, pemasangan perangkat, dan publikasi Play Store membutuhkan instruksi tersendiri.

## Skenario keuangan minimum

| Skenario | Hasil yang harus dibuktikan |
|---|---|
| Total 100.000, tunai diserahkan 120.000 | Penerimaan diterapkan 100.000, kembalian 20.000, utang 0 |
| Total 100.000, bayar 40.000 | Penjualan 100.000, penerimaan 40.000, utang 60.000 |
| Kasbon penuh 100.000 | Penjualan 100.000, penerimaan 0, utang 100.000 |
| Dua utang 60.000 dan 50.000, dibayar 80.000 | Utang tertua lunas, utang kedua tersisa 30.000; penjualan tidak bertambah |
| Checkout custom gagal di tengah penulisan | Produk, penjualan, pembayaran, dan alokasi baru tidak tersimpan |
| Bayar 80.000 melintasi dua utang, penjualan pertama dibatalkan | Hanya bagian pembayaran terkait penjualan pertama dikoreksi; bagian kedua tetap aktif |
| Transaksi tersimpan, printer gagal | Status keuangan tetap; cetak ulang memakai transaksi yang sama |
| CSV mengandung satu baris tidak valid | Tidak ada perubahan katalog |
| Restore salah password atau terinterupsi | Database lama tetap dapat digunakan atau dipulihkan saat startup |

Kasus konkret dan fixture ditambahkan bersama implementasi; tabel ini bukan klaim pengujian yang sudah dijalankan.

## Hasil aktual — 29 November 2026

- Migrasi scaffold ke React Native CLI 0.88.1 tanpa Expo selesai. React 19.3.0, TypeScript 6.0.3, dan OP-SQLite 19.0.6 dikunci dalam package/lockfile.
- Node 24.13.0 dan JDK 17 digunakan. SDK/build tools 37 dipasang untuk compileSdk 37; targetSdk 36, minSdk 26. Build memakai Gradle 9.4.1 dari template.
- Skrip Android meneruskan `process.execPath` sebagai `NODE_BINARY` untuk menghindari Gradle memakai Node sistem lama. Autolinking memanggil CLI lokal.
- `npm run typecheck`: lulus.
- `npm run lint`: lulus.
- `npm test`: 7 test lulus menggunakan SQLite nyata; checkout idempoten, rollback produk custom, kasbon FIFO, nama pelanggan sama, pembatalan lintas cicilan, snapshot/rollback restore, CSV, dan validasi nominal.
- `npm run bundle:android`: lulus, bundle produksi Metro dibuat di `/private/tmp/pos-android.bundle`.
- `npm run build:android`: lulus untuk armeabi-v7a, arm64-v8a, x86, dan x86_64. APK debug: `android/app/build/outputs/apk/debug/app-debug.apk`.
- `npm run test:android`: 4 test Kotlin lulus; round-trip Unicode, salt/nonce baru, kata sandi salah, modifikasi ciphertext, serta envelope/kata sandi tidak valid.
- Audit saat instalasi npm terakhir: 0 vulnerability. Pemeriksaan package, lockfile, dan runtime: tidak ada paket/import Expo.
- Ada peringatan deprecation pada template Gradle/React Native dan library. Build tetap lulus; kompatibilitas Gradle/AGP 10 belum dinyatakan.

Fase 1 selesai. Fase 2 sebagian: adapter database, migrasi awal, setup PIN, dan layar ringkasan sudah ditulis. Domain/repository untuk fase 3–5 tersedia dan memiliki pengujian, tetapi layar kasir/katalog/kasbon/riwayat/laporan serta orkestrasi file/backup belum dihubungkan. Pemindaian barcode, share struk, dan alur cetak Bluetooth di UI belum selesai.

Aplikasi belum dipasang/dijalankan pada emulator atau perangkat. PIN/Keystore, persistensi native setelah restart, serta printer fisik belum diuji melalui UI. Test Kotlin di atas berjalan pada JVM, bukan perangkat Android. APK ini adalah fondasi development, bukan POS lengkap siap rilis.

## Pembaruan fase 3 — 29 November 2026

- Lima layar sudah terhubung: Beranda, Kasir, Produk, Pelanggan, dan Riwayat. Root `default export` aplikasi dipulihkan karena entry point masih menggunakannya; ekspor `Home` dan style lokal tetap dipertahankan.
- Produk: tambah/ubah/nonaktifkan, kategori, barcode opsional, kode unik, harga jual, pencarian. Tidak ada pengelolaan stok.
- Kasir: keranjang bertahan saat pindah tab, ubah jumlah/hapus item, produk custom, konfirmasi nama yang sama, checkout tunai/transfer/QRIS manual, kasbon penuh/sebagian, pemilihan pelanggan, serta detail transaksi setelah commit.
- Produk custom mendapat kode otomatis dan kategori Umum saat checkout berhasil. Keranjang yang dikosongkan tidak menyimpan produk custom ke katalog.
- Pelanggan: tambah/pilih berdasarkan nama dengan ID terpisah, tawaran memilih pelanggan lama saat nama sama, saldo kasbon dan daftar transaksi. Riwayat/detail penjualan sudah dapat dibaca; UI pelunasan dan pembatalan masuk fase 4.
- Scanner menggunakan CameraX 1.7.0 dan ML Kit bundled 17.3.0 melalui activity native internal. Tidak ada paket npm baru atau dependensi Expo.
- `npm run typecheck` dan `npm run lint`: lulus.
- `npm test`: 13 test lulus. Tambahan menguji penggabungan keranjang, kuantitas, pratinjau pembayaran, input custom, katalog berubah/nonaktif, serta rollback kode/barcode duplikat.
- `npm run bundle:android`: lulus. `npm run build:android` dengan dependensi kamera native: lulus untuk konfigurasi Android project.
- APK diperbarui melalui install tanpa menghapus data pada emulator Vivo_v15 (`emulator-5554`). Nama toko dan PIN pengguna tetap dipertahankan; pengguna membuka kunci untuk pemeriksaan UI.
- UI emulator terverifikasi: seluruh tab, keranjang custom 2 × Rp10.000, kembalian Rp5.000 dari Rp25.000, kasbon sebagian Rp10.000, kasbon penuh Rp20.000, penolakan simpan kasbon tanpa pelanggan, dan kewajiban konfirmasi manual transfer sebelum tombol simpan aktif.
- UI memverifikasi draft custom belum masuk katalog, keranjang tetap ada setelah pindah tab, dan pembuangan draft tidak menambah transaksi. Jumlah transaksi toko tetap nol; smoke test tidak menyimpan transaksi ke database pengguna.
- Izin kamera, pembukaan scanner native, dan pembatalan kembali ke kasir berhasil diuji. Pembacaan barcode dari barang fisik belum diverifikasi. Log Metro sempat menunjukkan koneksi emulator `10.0.2.2:8081` terputus; debug host dipindahkan ke localhost melalui ADB reverse dan proses aplikasi dimulai ulang, tanpa reset data.

Checkout commit, rollback, snapshot, duplikasi, dan kasbon diuji pada SQLite nyata melalui test repository; smoke test UI dibatasi pada draft dan pratinjau agar tidak mencemari data toko. Scanner fisik, pelunasan/koreksi/laporan di UI, file backup/restore, serta printer masih memerlukan tahap berikutnya. Catatan lama di bagian sebelumnya merupakan hasil sebelum pengujian emulator dan pembaruan UI ini.

## Kategori retail dan format input Rupiah — 29 November 2026

- Migrasi data versi 2 menambahkan 13 kategori retail melalui insert idempoten. Kategori sendiri, produk, pelanggan, dan pengaturan lama dipertahankan. Restore snapshot versi 1 masih didukung dan mendapat kategori awal; envelope enkripsi backup tidak berubah.
- `CurrencyField` dipakai untuk harga katalog, harga custom, dan uang/nominal diterima. Tampilan memakai awalan Rp serta pemisah ribuan; state, SQLite, CSV, dan perhitungan tetap memakai integer Rupiah.
- Tempelan `Rp 15.000` dinormalisasi ke 15000. Nilai negatif, desimal, dan pemisah ambigu seperti `1.5`/`12.34` tidak diubah menjadi nominal lain; validasi memblokir penyimpanan. Menghapus digit pada nilai yang sudah diformat tetap mengelompokkan ulang ribuan.
- Typecheck, lint, dan bundle Metro: lulus. Seluruh 18 test lulus, termasuk input/paste/batas nominal, migrasi kategori pada database lama, idempotensi, preservasi kategori sendiri, dan restore backup versi 1.
- UI Vivo_v15: kategori Alat Tulis, Bumbu & Bahan Masak, dan Kebersihan Rumah terlihat; harga katalog 1234567 tampil `1.234.567` dan satu backspace menghasilkan `123.456`. Pemeriksaan UI custom/pembayaran tidak selesai karena aplikasi kembali ke layar PIN; kedua pemakaian komponen tersebut telah melalui typecheck dan pengujian perhitungan/normalisasi. Tidak ada produk atau transaksi uji yang disimpan.
- Perubahan hanya TypeScript/UI/data migration; tidak ada dependensi atau kode native baru. Pembaruan dimuat melalui Metro pada APK development yang sudah terpasang.

## Pembaruan fase 4 dan katalog — 29 November 2026

- Kategori Rokok ditambahkan. Produk baru mendapat kode singkatan kategori/nama (`RKK-SMPR`) dan suffix unik `-001`, `-002`; kode/barcode lama tidak ditulis ulang oleh migrasi.
- Skema versi 4 menyimpan pilihan satuan retail dan satuan sendiri. Migrasi/restore versi 1–3 mengisi pilihan awal serta mengambil satuan produk lama, tanpa mengubah file snapshot masukan.
- Form katalog dan custom memakai pemilih kategori/satuan yang dapat dicari. Pilihan sendiri disimpan saat produk disimpan atau checkout custom berhasil.
- Barcode baru mengikuti kode produk akhir, termasuk suffix unik. Barcode kemasan yang diisi manual tetap didukung. Pratinjau CODE128 memakai jsbarcode melalui object encoder dan View native, tanpa DOM/Expo.
- Pembayaran kasbon sebagian/lunas FIFO, detail alokasi, pembatalan penjualan/pembayaran, alasan dan konfirmasi pengembalian manual sudah dihubungkan ke UI. Pratinjau nominal diperiksa ulang saat commit.
- Tab Laporan menampilkan periode tanggal lokal, kejadian penjualan/pembayaran/pembatalan/pengembalian secara terpisah. Saldo kasbon adalah saldo terkini semua tanggal dan diberi label eksplisit.
- Import/export produk, template, dan export laporan CSV memakai pemilih file Android. Import menampilkan pratinjau, memblokir seluruh file jika ada kesalahan, dan memvalidasi ulang secara atomik saat commit. Harga CSV berupa integer tanpa pemisah ribuan.
- Typecheck, lint, 29 pengujian, dan bundle Metro lulus. Hasil build/perjalanan emulator dicatat setelah pemeriksaan selesai.
- Build QA (`npm run build:qa`) menggunakan package terpisah `com.posoffline.qa` dengan label POS Offline QA untuk pengujian transaksi tanpa mencemari data toko utama. Ini build development yang membutuhkan Metro.

Backup/restore terenkripsi melalui UI, pengingat backup, struk/share, printer Bluetooth, dan validasi fisik barcode/printer masih berada pada tahap berikutnya. Fondasi domain backup/kriptografi belum berarti alur file backup selesai.

Validasi lanjutan: build QA dan debug arm64-v8a berhasil; APK utama diperbarui di Vivo_v15 melalui install `-r` tanpa reset data/PIN. Empat test JVM BackupCrypto tetap lulus (bukan test pemilih file). QA sudah memiliki transaksi saat pemeriksaan UI, sehingga tidak ada transaksi pengujian baru yang disimpan/dibatalkan. Alur finansial diuji melalui SQLite test; validasi UI commit/reversal lengkap tetap perlu perjalanan tersendiri dengan dataset yang disepakati.

UI QA pada Vivo_v15: pemilih satuan dapat dicari dan memilih slop; pemilih kategori memilih Rokok; barcode CODE128 terlihat pada kartu produk. Tab Laporan menampilkan saldo kasbon terkini dengan label semua tanggal. Export CSV membuka DocumentsUI dan pembatalan kembali dengan aman. Template contoh berhasil disimpan melalui provider Android (pesan sukses aplikasi). Tidak ada transaksi pengujian baru atau pembatalan transaksi yang dilakukan pada data QA yang sudah ada. Pemindaian barcode fisik belum diuji.

Pembacaan CSV native juga diverifikasi: template tersimpan dibuka melalui DocumentsUI, pratinjau import menampilkan Produk contoh, lalu ditutup tanpa commit. Uji tulis file memakai nama otomatis baru dari provider, tidak menimpa template yang telah ada.

## Penyelesaian fitur aplikasi — 29 November 2026

- Profil toko, alamat/telepon, dan pesan akhir struk dapat diubah melalui Pengaturan.
- Backup terenkripsi terhubung ke pemilih lokasi Android, verifikasi ulang isi file setelah penulisan, tanggal backup terakhir, dan pengingat harian di Beranda.
- Restore mencakup dekripsi, validasi skema/relasi/perhitungan pada SQLite memori, ringkasan, konfirmasi penggantian penuh, dan backup pengaman terenkripsi wajib sebelum mengganti database yang berisi data. Instalasi bersih tidak perlu mengekspor database kosong. PIN lokal dipertahankan; pengaturan printer direset karena pairing mengikuti perangkat.
- Penggantian data dan metadata restore berlangsung atomik; SQLite menggunakan WAL dan synchronous FULL. Validasi tidak membuat staging plaintext di disk. Kata sandi hanya berada dalam state dialog dan tidak ditulis ke pengaturan/backup.
- Struk dari transaksi tersimpan dapat dipratinjau dan dibagikan sebagai PDF/gambar melalui FileProvider privat. PDF dipaginasi dan gambar panjang dipecah per halaman. Struk kasbon mempertahankan nominal saat penjualan; cetak ulang dari Riwayat bertanda SALINAN.
- Pemilihan perangkat Bluetooth paired, izin runtime Android 12+, koneksi Classic SPP dan pengiriman raster ESC/POS 384 dot telah dihubungkan. Timeout/kegagalan tidak memanggil perubahan transaksi. Pengiriman byte tidak diklaim sebagai bukti kertas tercetak.
- Skrip `build:offline` dan `build:qa:offline` menghasilkan APK dengan bundle tertanam dan dev support dimatikan, sehingga tidak bergantung pada Metro. Signing masih development.
- Pengujian otomatis: 37 tes TypeScript/SQLite lulus dan 7 tes JVM lulus (4 kriptografi + 3 raster). Regresi mencakup backup dibatalkan/gagal, restore instalasi bersih, tanggal kalender tidak valid, dan penghentian proses di tengah `Store.replaceSnapshot`: database file WAL lama pulih tanpa data parsial. Ini bukti crash-recovery SQLite melalui proses Node, bukan klaim force-kill restore Android.
- Validasi perangkat memakai paket `com.posoffline.qatest` di emulator headless read-only terpisah karena emulator utama sedang digunakan. Hasil perjalanan UI akhir dicatat terpisah setelah selesai.

Printer fisik, barang/barcode fisik, kompatibilitas model, kalibrasi kertas/encoding dan putus koneksi fisik membutuhkan perangkat yang belum tersedia. Pengujian kondisi storage penuh/izin file ditolak disimulasikan pada adapter/domain; provider Android aktual diuji melalui simpan/baca dan pembatalan. Tidak ada klaim uji storage penuh pada perangkat nyata.


## Hasil akhir validasi aplikasi — 29 November 2026

- 40 tes TypeScript/SQLite lulus, 9 tes JVM lulus (4 kriptografi, 3 raster ESC/POS, 2 pemetaan error perangkat); typecheck, lint, build APK QA dan utama mandiri lulus.
- APK mandiri memuat bundle Hermes dan berjalan pada emulator test API 33 dengan ADB reverse Metro dihapus serta mode pesawat aktif. Build target arm64-v8a.
- Perjalanan UI offline: setup/PIN → pelanggan → custom menjadi katalog → kasbon penuh Rp100.000 → struk PDF/gambar → Bluetooth nonaktif ditolak → backup terenkripsi diverifikasi → pelanggan tambahan → kata sandi restore salah ditolak → backup pengaman → restore penuh → pelanggan tambahan hilang → PIN lama tetap berlaku.
- Lanjutan UI: cicilan Rp40.000 → pelunasan Transfer Rp60.000 dengan konfirmasi manual → pembatalan pembayaran Rp60.000 → kasbon terbuka Rp60.000 → pembatalan penjualan dengan pengembalian hanya Rp40.000 dan penghapusan utang Rp60.000 → laporan.
- Database asli dari paket test (bukan database utama) disalin bersama WAL setelah force-stop dan diperiksa menggunakan Store/SQLite: 1 penjualan dibatalkan, 2 pembayaran, penerimaan Rp100.000, 2 refund total Rp100.000, penerimaan bersih Rp0, piutang Rp0. Integritas serta validator snapshot terbaru lulus.
- PDF 1 halaman dan PNG 384×674 terbentuk; dialog share terbuka dan dibatalkan tanpa pengiriman ke penerima. PNG diperiksa visual: nominal kasbon awal tetap Rp100.000 dan penanda SALINAN tampil pada salinan berikutnya.
- Backup/restore menolak identitas wajib null, nama pilihan/tampilan bertipe salah, ukuran teks di luar kontrak, angka bukan integer, serta tanggal kalender tidak valid sebelum penggantian data aktif. Tanggal arsip backup dan tanggal restore dicatat terpisah.
- Pembatalan uji otomatis sempat berhenti pada label di luar posisi scroll dan input konfirmasi kata sandi yang tidak sama. Pengisian/scroll harness diperbaiki; validasi aplikasi menolak nilai salah dan perjalanan berikutnya selesai. Tidak ada bypass PIN atau manipulasi saldo untuk melewati pengujian UI.

Lihat docs/VALIDATION.md untuk batas bukti dan prosedur uji fisik. Signing produksi dan publikasi tidak dilakukan.

Handoff akhir: APK utama mandiri telah dipasang ulang di Vivo_v15 dengan install `-r` tanpa reset data/PIN. Paket test terbaru berhasil cold start offline, meminta PIN yang sama, dan mempertahankan riwayat pembatalan. Emulator headless test ditutup setelah validasi; emulator Vivo_v15 dibiarkan berjalan.


## Claymorphism — 29 November 2026

UI telah memakai palet lavender/mint/peach, komponen clay/recessed, ikon vektor lokal, ikon launcher adaptive, dashboard dan navigasi baru. Barcode/struk tetap hitam-putih. Layout diuji pada emulator berukuran normal dan kompak; label yang terpotong diperbaiki. Typecheck, lint, 40 tes domain, 9 tes native JVM, dan build mandiri lulus. APK utama/QA/test diperbarui di Vivo_v15 tanpa reset data/PIN. Rincian dan gambar hasil implementasi: docs/design/README.md. Uji visual HP fisik belum dilakukan.

## Cetak barcode produk

Selesai: cetak dari katalog, preview CODE128, jumlah 1–20, pemilihan printer bersama struk, renderer raster 384 dot dan validasi batas lebar. Scan mendukung kode produk lama tanpa barcode dan menolak identitas ambigu. Tidak ada mutasi keuangan dari cetak. Validasi: 46 tes domain/SQLite, 13 tes JVM, typecheck, lint, build mandiri dan UI emulator; rincian pada VALIDATION.md. Uji printer/scan fisik masih diperlukan.

Cetak beberapa produk tersedia melalui **Produk → Cetak barcode banyak produk**. Cari dan pilih produk, isi jumlah 1–20 per produk, maksimal total 100 label. Pencarian tidak menghapus pilihan. Semua label dan identitas barcode divalidasi sebelum pengiriman pertama. Produk dikirim berurutan; kegagalan menghentikan antrean dan menyebutkan produk serta jumlah label sebelumnya yang sudah dikirim. Periksa hasil sebagian sebelum mengulang. Pilihan/jumlah label tidak disimpan ke katalog atau transaksi.
