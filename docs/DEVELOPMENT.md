# Panduan developer POS

## Setup dan pemeriksaan harian

Gunakan versi Node sesuai `package.json`, lalu jalankan `npm ci`. Script `prepare` memasang hook lokal Husky (`.husky/_`); hook ikut aktif pada instalasi berikutnya. Jika dependency sudah terpasang sebelum konfigurasi ini, jalankan `npm run prepare` sekali. Tidak perlu memasang tool global.

```sh
npm run format       # format source, tests, scripts, dan konfigurasi yang dikelola
npm run lint:fix     # perbaikan lint yang aman
npm run check        # format check, lint, typecheck; tanpa mutasi
```

VS Code memiliki rekomendasi Prettier dan ESLint di `.vscode/extensions.json`. Format saat save mengikuti konfigurasi proyek; organize imports dan perbaikan lint berjalan pada save eksplisit. Editor lain dapat memakai `.editorconfig` dan perintah npm yang sama.

## Menemukan kode

- `App.tsx`: root provider dan entry login.
- `src/app/PosApp.tsx`: navigasi dan keranjang lintas tab.
- `src/feature/<fitur>/ui`: layar, form, picker, dan detail masing-masing dalam file sendiri. Contoh: `kasir/ui/CustomProductForm.tsx`, `kasir/ui/PaymentForm.tsx`, `produk/ui/ProductForm.tsx`.
- `src/feature/<fitur>/domain`: aturan dan helper murni milik fitur. Status pembayaran berada di `keuangan/domain/paymentStatus.ts`.
- `src/feature/<fitur>/data`: adapter/use case penyimpanan fitur, misalnya CSV produk atau sesi suara.
- `src/shared/data`: skema, koneksi, dan Store lintas tabel. Transaksi finansial tidak dipecah sekadar demi merapikan folder.
- `src/shared/ui`: komponen bersama dalam file bernama (`Button`, `Field`, `Sheet`, dan lainnya), `styles.ts` untuk `ui`, `theme.ts` untuk warna. Tidak ada barrel `shared.tsx`.

Gunakan props bernama dan nama callback yang menjelaskan aksi. Pisahkan state menjadi deklarasi masing-masing. Letakkan style besar pada `*.styles.ts`; style dinamis kecil boleh dekat JSX. Satu komponen utama per file bukan berarti setiap helper pendek harus dipindah ke file baru.

## Saat commit

Stage file yang memang siap direview, lalu commit seperti biasa. Jangan melakukan commit sungguhan hanya untuk mencoba hook pada repository kerja.

1. Husky menjalankan `.husky/pre-commit`.
2. lint-staged membuat backup dan menyembunyikan perubahan unstaged sementara.
3. Hanya JS/TS staged yang diproses ESLint dan Prettier; JSON staged diproses Prettier. File yang diabaikan konfigurasi tool tidak dipaksakan untuk diformat.
4. Typecheck berjalan setelah task format/lint, saat perubahan unstaged masih tersembunyi. Ini mencakup proyek TypeScript, bukan hanya file yang sedang diubah.
5. Hasil formatter masuk staging, lalu perubahan unstaged dipulihkan. Kegagalan membatalkan commit; jangan melewati pemeriksaan dengan menonaktifkan hook.

Karena task memakai pola file yang sama, `--concurrent false` wajib dipertahankan. Jangan menambahkan `git add` manual atau menonaktifkan backup lint-staged. Untuk refactor perpindahan file, stage sumber lama, tujuan baru, dan seluruh import terkait secara lengkap. File baru yang belum dilacak tetap perlu dipilih dan di-stage secara sengaja.

Jika commit ditolak setelah perbaikan otomatis, lihat staged diff sebelum mencoba lagi. Format yang berubah bukan bukti perubahan bisnis. Hook tidak menjalankan tes aplikasi, build, pemasangan APK, atau screenshot.

## Batas otomatisasi

Formatter dan ESLint menjaga bentuk kode; pemilihan nama, batas komponen, kebenaran aturan bisnis, serta aksesibilitas tetap memerlukan review. Typecheck tidak membuktikan checkout, backup, printer, atau UI perangkat bekerja. Android/Kotlin mengikuti style native yang ada; tooling JS ini tidak mengklaim memformat atau memvalidasi build Kotlin.

Validasi hook dilakukan pada repository Git sementara: autoformat, penolakan syntax/type error, perlindungan partial staging, serta penolakan type error pada staging meskipun working tree memiliki perbaikannya. Tidak membuat commit atau mengubah staging pada repository POS.


## Tema dinamis

Ambil token lewat `useTheme()` dari `src/shared/ui/ThemeProvider.tsx`. `ui` juga dibuat dari tema aktif. Style besar memakai hook style berbasis `useMemo`, bukan StyleSheet warna yang dibekukan saat modul dimuat. Default statis di `theme.ts` hanya untuk membangun tema awal dan konstanta netral.

Setting yang disimpan hanya `primaryColor`. `primaryInk` merupakan shade lebih gelap; `lavender` dan `primaryMuted` diturunkan dari warna yang sama. Kontras minimum 4.5:1 terhadap tulisan putih mengikuti [WCAG G18](https://www.w3.org/WAI/WCAG21/Techniques/general/G18). Warna terlalu terang ditolak oleh form. Warna semantik dan tinta cetak tidak berubah.

Provider tidak memakai key berdasarkan warna, sehingga pergantian tema memperbarui consumer tanpa me-remount shell. Tema dimuat saat database siap sebelum login ditampilkan dan disesuaikan kembali setelah restore. Backup lama tanpa setting memakai ungu default.

### Loading saat membuka layar

- Gunakan `LoadingState` untuk indikator bertema dengan label proses dan placeholder yang ramah aksesibilitas.
- Gunakan `DeferredContent` di luar komponen yang membaca SQLite atau menyiapkan daftar/grafik berat. Komponen anak baru dipasang setelah dua frame; menaruh query di parent tetap akan memblokir indikator.
- Gunakan `DeferredSheet` untuk menyiapkan layar sheet yang memiliki komponen `Sheet` sendiri. Untuk form dengan shell `Sheet` yang sudah terpisah dari isinya, letakkan `DeferredContent` di dalam shell, seperti `ProductForm`.
- Boundary halaman hanya berganti saat navigasi. Jangan memakai revision, warna tema, teks pencarian, atau isi keranjang sebagai key boundary: remount dapat membuang state form.
- Loading ini memberi kesempatan indikator tampil sebelum pekerjaan sinkron; tidak memindahkan SQLite atau render ke background thread. Operasi simpan/perangkat tetap memakai status busy dan pencegahan ketukan ganda milik alurnya.

Skenario UI manual untuk perubahan loading (belum diverifikasi di perangkat):

1. Buka aplikasi, pindah Beranda/Produk/Riwayat/Laporan/Pelanggan/Kasbon; indikator tampil sebelum isi, lalu daftar dapat dipakai.
2. Buka pemilih produk, pelanggan, kategori, detail transaksi/pembayaran, cetak barcode, suara, dan scan kemasan. Tutup segera saat loading; layar tidak terbuka lagi sendiri.
3. Isi keranjang, pindah tab, kembali ke Kasir. Isi dan total keranjang tetap sama. Buka pembayaran dan kembali tanpa menyimpan; tidak ada transaksi baru.
4. Isi form produk, tunggu refresh berkala atau aplikasi kembali aktif. Form tidak kosong. Ganti tema pada layar yang tersedia; warna loading mengikuti tema.
5. Buka grafik laporan, tutup sebelum siap, lalu buka ulang. Grafik tidak muncul sendiri setelah ditutup.
