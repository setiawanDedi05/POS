# Scan tulisan utama kemasan

Kamera CameraX dan galeri memakai ML Kit Text Recognition Latin
`com.google.mlkit:text-recognition:16.0.1`. Model berada di APK dan tidak perlu
unduhan saat digunakan. Runtime MediaPipe serta model pencocokan MobileNet lama
dihapus. Model milik pemindai barcode tetap dipertahankan. Foto katalog tidak lagi disimpan.

Referensi: https://developers.google.com/ml-kit/vision/text-recognition/v2/android

## Alur

1. Arahkan bagian depan satu kemasan ke kamera.
2. Kamera memproses maksimal satu frame sekaligus setiap minimal 500 ms.
3. OCR memilih maksimal lima baris terbesar yang tingginya minimal setengah baris
   terbesar pada frame. Urutan baca dipertahankan. Teks kecil seperti komposisi
   dan peringatan diabaikan bila di bawah ambang ini. Ukuran tulisan merupakan
   heuristik visual, bukan jaminan bahwa baris tersebut adalah merek.
4. Kamera mengumpulkan semua bacaan utama yang tidak kosong selama sekitar tiga
   detik sejak siap, lalu menutup otomatis tanpa syarat stabil. Maksimal 12 bacaan
   berukuran 2.000 karakter disimpan sementara di memori. Bacaan pertama tidak
   ditimpa bacaan berikutnya. Sesi dibersihkan saat kembali dari background.
5. Setiap bacaan dicocokkan ke katalog aktif secara terpisah. Kandidat digabung
   menurut ID produk; kemunculan di lebih banyak bacaan mendapat urutan lebih tinggi,
   kemudian posisi terbaik kandidat pada satu bacaan. Skor seri mempertahankan
   urutan kemunculan. Maksimal lima kandidat ditampilkan. Ini heuristik, bukan
   confidence OCR. Bacaan berbeda tidak digabung menjadi teks yang mencampur varian.
6. Kasir memeriksa nama, varian, ukuran, dan harga sebelum memilih. Tidak ada
   penambahan otomatis. Galeri tetap menghasilkan satu bacaan dengan aturan yang sama.
   Jika semua bacaan kosong atau tidak cocok, hasil menyediakan scan ulang/manual.

Preview berisi status singkat, panel OCR mentah yang dapat digulir, dan tombol
Batal. Panel menampilkan hasil OCR lengkap sebelum pemilihan baris utama, maksimal
10.000 karakter. Tidak ada tombol Cari produk atau teks OCR pada daftar kandidat. Frame tidak disimpan
atau dikirim ke server. Perubahan kamera memerlukan pembaruan APK native.

## Pencocokan kandidat

Nama dinormalisasi menurut kapital, tanda baca, diakritik, dan pemisahan angka/satuan.
Kata umum berbobot lebih rendah daripada kata pembeda menurut frekuensi katalog.
Kata identitas pertama nama katalog wajib terbaca, dengan kecocokan berbobot minimal
30%. Katalog diasumsikan menaruh identitas/merek di awal. Varian yang bertentangan
dalam keluarga identitas sama disaring. Ukuran eksplisit yang bertentangan juga
disaring; 1,5 liter setara 1500 ml. Angka batang membedakan isi 12 dan 16. Angka akhir
nama katalog tanpa satuan dipakai sebagai pembeda isi/model.

Jika tulisan utama hanya Sampoerna Mild tanpa jumlah atau varian, beberapa kandidat
masih wajar. Ukuran kecil bisa terbuang oleh pemilihan baris. Jika identitas pertama
tidak terbaca, kandidat dapat kosong. Tidak ada koreksi typo otomatis atau klaim
akurasi kamera. Barcode dan pencarian manual tetap tersedia.

Schema 5 menghapus setting foto katalog lama. Produk, transaksi, dan PIN tetap
dipertahankan. Perbarui APK tanpa uninstall. Tidak ada perubahan finansial dari pemindaian.

## Validasi

- Tes TypeScript mencakup pencocokan, satuan setara, kandidat yang bertentangan,
  nama tanpa satuan, serta Sampoerna Mild 16 pada fixture 877 produk.
- Tes native pemilihan baris mencakup tulisan utama vs peringatan kecil, jumlah
  batang kecil, frame kosong/angka saja, dan batas lima baris dalam urutan baca.
- Pengujian teks dan pemilihan baris tidak membuktikan akurasi OCR perangkat fisik.

## Penerimaan manual yang belum dijalankan

- Mode pesawat sejak pertama memakai APK: kamera/galeri dapat memindai.
- Arahkan Sampoerna Mild dari depan; kamera menutup sekitar tiga detik dan kandidat
  muncul tanpa tombol pencarian. Bandingkan isi 12/16 serta Merah/Menthol.
- Goyangan kecil atau bacaan berubah-ubah tidak menahan kamera tanpa batas.
- Kemasan asing, gelap, atau frame kosong menghasilkan pemulihan scan ulang/manual.
- Batal, kembali Android, background/foreground, izin ditolak, dan foto galeri rusak
  tidak menyebabkan crash atau loading tertahan.
- Data dan PIN tetap tersedia setelah pembaruan APK.

Hasil validasi implementasi: format/lint/typecheck, 10 tes pencocokan teks, dan
21 tes native lolos. APK QA offline arm64 versionCode 83 berhasil dibuat.
APK tidak dipasang; kamera fisik belum diuji.


## Penghapusan foto katalog

Migrasi 4 ke 5 menghapus `productPhoto:*` secara atomik. Form, thumbnail foto,
pengambilan foto katalog, cache, dan ekspor foto telah dihapus. CSV lama dengan
kolom foto tetap dapat diimpor, tetapi fotonya diabaikan. Backup versi 1–4 tetap
diterima; foto lama divalidasi dan dibuang sebelum penggantian data. Penulisan
setting foto baru ditolak. OCR kamera/galeri tetap berjalan tanpa menyimpan gambar.

Migrasi tidak melakukan VACUUM; halaman SQLite yang dibebaskan dapat dipakai ulang.
Ukuran file database di disk belum tentu langsung mengecil. Backup/CSV baru tidak
membawa payload foto. Pengurangan ukuran dan performa perangkat belum diukur.

Validasi penghapusan foto: format/lint/typecheck, seluruh 103 tes aplikasi, dan
21 tes native lolos. APK QA offline arm64 build 85 berhasil. Migrasi hanya
diuji pada SQLite tes; APK tidak dipasang dan database/PIN perangkat tidak diakses.

Panel OCR mentah ditampilkan kembali atas permintaan pengguna. Penutupan otomatis
sekitar tiga detik dan pencocokan tulisan utama tidak berubah; teks tidak disimpan
ke database atau log. Panel dibatasi 120 dp atau 18% tinggi layar.


## Regresi beberapa bacaan

- Bacaan pertama benar tetap menjadi kandidat saat dua bacaan berikutnya tidak cocok.
- Bacaan 600 ml dan 1500 ml diperiksa terpisah; keduanya dapat menjadi kandidat.
- Kandidat berulang naik urutan tanpa duplikat, sementara kandidat sekali tetap
  dipertimbangkan. Daftar akhir tetap dibatasi lima; bacaan keliru yang berulang
  masih bisa memengaruhi peringkat dan perlu konfirmasi kasir.
- Tes native memastikan bacaan awal tidak tertimpa, bacaan kosong diabaikan,
  pengulangan dipertahankan untuk peringkat, sesi baru kosong, dan payload dibatasi.

Validasi beberapa bacaan: format/lint/typecheck, seluruh 106 tes aplikasi dan 24
tes native lolos. APK QA offline arm64 build 90 berhasil dibuat. Belum dipasang
atau diuji pada kemasan fisik.
