# Perapian desain POS

Mode: Operate. Kasir satu toko bekerja pada Android portrait, termasuk layar sekitar 343 dp. Kebutuhan produk tetap mengacu ke REQUIREMENTS.md.

## Direction contract

- **THESIS:** Keranjang, nominal, dan daftar lebih cepat dipindai; dekorasi tidak mengambil ruang kerja.
- **OWN-WORLD:** Permukaan putih pada latar netral hangat, aksen hijau tua, border 1 dp, radius 10–14 dp, tanpa shadow. Lunas hijau, kasbon amber, batal merah dengan label teks.
- **STORY:** Buka toko, mulai transaksi, periksa keranjang dan total, lalu konfirmasi pembayaran. Pengelolaan file dan grafik tersedia lewat aksi tersendiri.
- **FIRST VIEWPORT:** Header ringkas, konten utama, tab docked. Beranda menempatkan penjualan dan Mulai transaksi di atas. Katalog menempatkan pencarian sebelum pengelolaan file.
- **FORM:** seed: none (pinned), mengikuti instruksi pengguna “permukaan netral hangat/bersih, border tipis 1 px” dan “bottom tab bar docked/ringkas”.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Batas

Tidak mengubah skema, perhitungan uang, checkout, reversal, keamanan PIN, enkripsi, atau protokol printer. Pengaturan, backup, struk, dan cetak barcode mewarisi komponen bersama. Screenshot lama `clay-*` adalah referensi sebelum perubahan.
