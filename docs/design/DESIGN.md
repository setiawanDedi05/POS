---
name: POS Android
description: Antarmuka kasir offline, netral hangat dengan satu aksen hijau tua.
colors:
  primary: "#17624F"
  primary-ink: "#124B3D"
  ink: "#242B28"
  muted: "#626B65"
  border: "#D6DCD6"
  background: "#F5F5F0"
  paper: "#FFFFFF"
  selected: "#E6EFE9"
  paid: "#E4F2E9"
  paid-ink: "#23623E"
  debt: "#FFF0D6"
  debt-ink: "#805015"
  danger: "#FCE8EA"
  danger-ink: "#A52D39"
typography:
  title:
    fontSize: "24sp"
    fontWeight: 800
    letterSpacing: "-0.5sp"
  heading:
    fontSize: "18sp"
    fontWeight: 700
    letterSpacing: "-0.3sp"
  body:
    fontSize: "15sp"
    lineHeight: "23sp"
  muted:
    fontSize: "13sp"
    lineHeight: "20sp"
  label:
    fontSize: "12sp"
    fontWeight: 700
    letterSpacing: "0.2sp"
rounded:
  chip: "8dp"
  control: "10dp"
  compact-card: "12dp"
  card: "14dp"
spacing:
  compact-list: "8dp"
  card-gap: "10dp"
  group: "12dp"
  card-padding: "14dp"
  page: "16dp"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "10dp 12dp"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.control}"
    padding: "10dp 12dp"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.danger-ink}"
    rounded: "{rounded.control}"
    padding: "10dp 12dp"
---
# Sistem desain POS

## Overview

Mode **Operate**: kasir menyelesaikan pekerjaan berulang pada Android portrait. Arah yang disetujui pengguna adalah permukaan netral hangat dan bersih, satu aksen kuat, border tipis, tab docked ringkas, serta daftar lebih rapat. Hierarki datang dari ukuran teks, jarak, dan warna permukaan.

Dokumen ini mencatat implementasi di `src/ui/theme.ts`, `shared.tsx`, `PosApp.tsx`, `Catalog.tsx`, dan `Reports.tsx`. Kebutuhan produk tetap mengikuti `docs/REQUIREMENTS.md` dan `AGENTS.md`. Ukuran layout React Native di sini adalah dp; ukuran font mengikuti skala teks sistem (sp). Belum ada nama metafora kreatif tambahan yang disetujui.

**Key Characteristics:**
- Permukaan putih dengan aksen hijau tua dan border datar.
- Nominal tabular, label Indonesia, dan status yang terbaca lewat teks.
- Kepadatan daftar meningkat tanpa mengecilkan kontrol sentuh bersama.

## Colors

Palet netral hangat memakai hijau tua untuk tindakan utama dan pilihan; hijau, amber, dan merah digunakan untuk makna status.

### Primary
- `primary` untuk aksi utama, harga, ikon aktif, dan border fokus.
- `primary-ink` untuk teks tombol sekunder, tab terpilih, dan nominal utama beranda.

### Neutral
- `ink` untuk isi utama; `muted` untuk bantuan, placeholder, label, dan tab tidak aktif.
- `background` untuk halaman; `paper` untuk kartu/input; `border` untuk pembatas; `selected` untuk latar pilihan.
- `paid` / `paid-ink` untuk lunas, `debt` / `debt-ink` untuk kasbon, `danger` / `danger-ink` untuk pembatalan dan kesalahan. Status selalu memuat label teks.

Nama ekspor lama `lavender`, `mint`, `peach`, dan `pink` tetap dipakai kode; padanannya adalah selected, paid, debt, dan danger. `white` dan `paper` bernilai sama. Barcode dan struk cetak tetap hitam di atas putih.

Teks sekunder memakai `muted`, bukan warna border. Border yang lembut membantu pemisahan permukaan; jangan menggunakannya sebagai satu-satunya petunjuk interaktif. Rasio pasangan teks dicatat dalam sidecar dari perhitungan sRGB; angka tersebut belum membuktikan keseluruhan aksesibilitas layar, khususnya state opacity dan pembesaran font.

## Typography

Font sistem Android tanpa font kustom. Hierarki bersama mengikuti token frontmatter. Harga utama memakai 18sp/800, nama dan harga produk ringkas 15sp/20sp dengan bobot 700/800, input 16sp, tombol 14sp/700, dan badge status 12sp/700. Nilai penjualan beranda memakai 34sp/800 dan letter spacing -1.2sp.

Nominal memakai `fontVariant: ['tabular-nums']`. Label tab 11sp, bobot 800 saat dipilih dan 500 saat tidak aktif. Label tab satu baris dapat menyusut sampai 0.85; jangan mengasumsikan skala font besar telah teruji hanya dari aturan ini.

## Layout

Halaman memakai padding 16dp, padding bawah 24dp, dan gap 12dp. Kartu umum memiliki padding 14dp dan gap 10dp. Daftar ringkas memakai gap 8dp, kartu padding 12dp, dan gap isi 5dp. Baris umum memakai gap 10dp; pasangan label/nilai memakai gap 12dp.

Enam tujuan tetap tersedia: Beranda, Kasir, Produk, Pelanggan, Riwayat, Laporan. Tab docked membagi lebar sama rata, padding wadah 4dp, dan tinggi minimum item 52dp. Panel total kasir melekat di bawah konten. Ukuran sekitar 343dp adalah sasaran layar sempit, bukan breakpoint terprogram.

## Elevation & Depth

Kartu dan kontrol bersama tidak memakai shadow atau elevation. Permukaan putih, pilihan berwarna pucat, dan border 1dp memberi pemisahan. Nama token `clay` dipertahankan untuk kompatibilitas pemanggil, tetapi kini hanya berisi border dan radius.

## Shapes

Radius kartu 14dp, kartu ringkas dan badge status 12dp, kontrol/input/ikon 10dp, serta chip/tab 8dp. Notice memakai radius 18dp. Border umum 1dp; jangan mengubah semua radius menjadi satu nilai karena anatomi komponen berbeda.

## Components

- **Buttons:** solid hijau, sekunder putih berborder, atau berbahaya merah muda dengan teks merah. Tinggi dan lebar minimum 48dp. State ditekan opacity 0.75; disabled opacity 0.4 dan semantics disabled. Label umumnya membungkus; `fitLabel` secara eksplisit mengizinkan satu baris dengan skala minimum 0.8.
- **Icon buttons:** 48×48dp, radius 10dp, putih berborder, label aksesibilitas wajib.
- **Inputs:** label tetap terlihat, tinggi dasar minimum 52dp, padding horizontal 15dp, border hijau saat fokus. Noneditable opacity 0.6. Input mata uang memiliki awalan Rp, angka tabular 20sp/700, dan pesan validasi Rupiah bulat.
- **Chips:** minimum tinggi 48dp, padding 8dp vertikal/10dp horizontal, latar putih; aktif memakai selected, border hijau, teks primary-ink, dan selected accessibility state.
- **Categories:** header kategori memakai background netral, border 1dp, radius 12dp, padding 12dp, margin atas 10dp, serta nama dan jumlah produk berwarna ink. Kartu katalog/kasir tidak memakai warna khusus per kategori.
- **Switches:** Switch native pada katalog, kasir, keuangan, backup, dan cetak barcode memakai track aktif primary, track tidak aktif border, serta thumb putih. Warna track tidak menggantikan label kontrol.
- **Cards/status:** kartu datar dengan token radius/padding; badge status memiliki titik kecil dan label. Warna tidak menggantikan teks.
- **Navigation:** tablist dengan role tab dan selected state. Ikon 21dp, jarak ikon/label 4dp; Kasir memuat jumlah baris keranjang dan accessibility hint.
- **Sheets:** Modal layar penuh dengan animasi slide native, safe area, header berlatar background dan tombol kembali berlabel Tutup. Busy menonaktifkan penutupan. Ini bukan bottom sheet sebagian layar.
- **Product management:** CSV dan cetak barcode massal berada di sheet Kelola & cetak. Form produk dikelompokkan menjadi Info produk, Harga & satuan, Kode & barcode.
- **Reports:** grafik dan ringkasan grafik ditampilkan lewat Lihat grafik & ringkasan; aksi berubah menjadi Sembunyikan grafik. Ringkasan finansial utama dan pilihan jenis laporan tetap tersedia ketika grafik ditutup.

## Do's and Don'ts

### Do:
- **Do** gunakan border 1dp dan aksen primary untuk hierarki tindakan.
- **Do** pertahankan label status dan kontrol sentuh bersama minimal 48dp.
- **Do** gunakan nominal tabular dan pasangan warna teks semantik.
- **Do** bedakan bukti pemeriksaan kode, emulator, dan printer fisik.

### Don't:
- **Don't** tambahkan shadow dekoratif pada kartu dan kontrol bersama.
- **Don't** gunakan warna status sebagai satu-satunya informasi.
- **Don't** menyiratkan transfer/QRIS telah diverifikasi penyedia.
- **Don't** menerapkan palet aplikasi ke barcode atau struk cetak.

Dokumentasi ini bersumber dari kode. Bukti screenshot dan hasil pemeriksaan visual sesi ini dilaporkan terpisah; dokumen ini tidak mengklaim semua layar, ukuran font, perangkat, atau model printer sudah diuji.
