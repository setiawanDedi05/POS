# Pencocokan kemasan offline

Kamera dan galeri memakai MediaPipe Image Embedder dengan MobileNet V3 Small.
Foto katalog berasal dari SQLite; gambar dan embedding tidak dikirim ke server.
Model disertakan di APK, tanpa unduhan model saat aplikasi digunakan.

## Model dan dependency

- Runtime Android: `com.google.mediapipe:tasks-vision:0.10.35`, dikunci di Gradle.
  Manifest library memakai minSdk 24, sehingga tetap mendukung minSdk 26 aplikasi.
- Model: `android/app/src/main/assets/mobilenet_v3_small.tflite`.
- Sumber versi 1: https://storage.googleapis.com/mediapipe-models/image_embedder/mobilenet_v3_small/float32/1/mobilenet_v3_small.tflite
- SHA-256: `bbbb4c51a55a53905af1daec995ca1aae355046f8839bb8c9f5ce9271394bc40`.
- Lisensi model: Apache 2.0, disertakan di assets sebagai `mobilenet_v3_small.LICENSE.txt`.
- Dokumentasi: https://developers.google.com/edge/mediapipe/solutions/vision/image_embedder
- Model card: https://huggingface.co/litert-community/MediaPipe-ImageEmbedder-MobileNet-V3-Small

## Perilaku

Embedding foto katalog dicache di memori berdasarkan SHA-256 isi foto, maksimum
1.024 foto. Foto yang diubah otomatis memakai kunci baru; cache hilang saat proses
aplikasi berhenti. Tidak ada perubahan skema atau isi database.

Hanya kandidat dengan cosine similarity minimal 0,75 yang ditampilkan. Kandidat
diurutkan menurut cosine similarity, maksimum lima, dengan indeks katalog
sebagai penentu urutan ketika skor sama. Foto katalog rusak dilewati tanpa menggeser
pemetaan indeks produk. Kegagalan inisialisasi model/inference menjadi error,
tanpa diam-diam beralih ke pencocokan warna lama.

Kamera memproses seluruh frame yang sudah dikoreksi rotasinya setiap minimal 400 ms,
seperti galeri yang membandingkan foto utuh. Kamera tidak lagi memotong kotak tengah
70% yang dapat membuang bagian kemasan. Saat skor kandidat
teratas mencapai 0,75, kamera langsung menutup dan menampilkan kandidat. Angka ini
heuristik awal, bukan persentase kepastian identitas produk. Tombol Lihat kandidat
tetap dapat membuka hasil setelah frame pertama diproses, termasuk hasil kosong
jika belum ada kandidat yang lolos ambang. Galeri memakai penyaring yang sama.
Tidak ada penambahan produk otomatis.

Kasir wajib memeriksa nama, varian, ukuran, dan harga sebelum memilih. Model umum
ini belum dilatih khusus untuk katalog toko; varian kemasan sangat mirip tetap
dapat tertukar. Barcode dan pencarian manual tetap tersedia.

## Penerimaan manual pada perangkat

Skenario berikut harus dijalankan dengan APK baru; bukan bukti pengujian yang
sudah dilakukan:

1. Foto produk yang sama melalui galeri menempatkan produk tersebut di urutan atas.
2. Kemasan fisik diarahkan ke tengah kamera; hasil yang lolos ambang langsung
   menutup kamera dan membuka kandidat, tanpa otomatis menambah keranjang.
3. Bandingkan merek sama dengan varian/ukuran berbeda dan dua kemasan berwarna sama.
4. Ulangi dengan cahaya, jarak, sudut, serta latar berbeda. Catat salah kandidat
   sebelum mengubah ambang; jangan menganggap skor sebagai confidence terkalibrasi.
5. Ubah foto produk, scan ulang, lalu restore katalog lain: kandidat memakai foto
   terkini, bukan embedding lama.
6. Mode pesawat, batal kamera, izin ditolak, katalog tanpa foto, dan foto rusak
   tetap memberikan hasil atau pemulihan yang dapat dipahami.
7. Bandingkan hasil galeri dan kamera untuk kemasan yang sama dengan seluruh
   produk terlihat. Kemasan tinggi tidak terpotong saat dibandingkan. Jika skor
   belum lolos ambang, kamera tetap terbuka dan menampilkan pesan belum cocok;
   Lihat kandidat dapat membuka hasil kosong untuk beralih ke pencarian manual.

## Validasi implementasi

- Typecheck, lint, dan pemeriksaan format file UI lolos.
- Build awal integrasi embedding QA mandiri arm64 berhasil: `com.posoffline.qatest`, versi `1.2.0-qa` (76).
- Setelah penyaring kandidat dan kamera dengan frame utuh diperbaiki, seluruh 26
  tes native lolos, termasuk sembilan tes embedding/ranking/penyaring/checksum.
  Kompilasi Kotlin, typecheck, dan lint lolos. Tes ini tidak menjalankan inference
  kamera fisik; APK perlu dibuild ulang untuk memuat kedua perbaikan tersebut.
- Pemeriksaan ZIP APK memastikan model berchecksum sesuai, model tidak dikompresi,
  lisensi, bundle JavaScript, dan JNI MediaPipe arm64 tersedia.
- APK belum dipasang atau diuji pada emulator/perangkat pada iterasi ini.
  Akurasi, waktu persiapan katalog, dan respons kamera fisik belum diukur.
