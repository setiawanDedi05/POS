---
name: POS Android
description: Antarmuka kasir offline, netral terang dengan satu aksen ungu.
colors:
  primary: "#7028FF"
  primary-ink: "#6020DA"
  ink: "#201C2B"
  muted: "#797387"
  border: "#E7E3F0"
  background: "#FAF9FD"
  paper: "#FFFFFF"
  selected: "#F1EBFC"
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
- Permukaan putih dengan aksen ungu dan border datar.
- Nominal tabular, label Indonesia, dan status yang terbaca lewat teks.
- Kepadatan daftar meningkat tanpa mengecilkan kontrol sentuh bersama.

## Colors

Palet netral hangat memakai ungu untuk tindakan utama dan pilihan; hijau, amber, dan merah digunakan untuk makna status.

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

- **Buttons:** solid ungu, sekunder putih berborder, atau berbahaya merah muda dengan teks merah. Tinggi dan lebar minimum 48dp. State ditekan opacity 0.75; disabled opacity 0.4 dan semantics disabled. Label umumnya membungkus; `fitLabel` secara eksplisit mengizinkan satu baris dengan skala minimum 0.8.
- **Icon buttons:** 48×48dp, radius 10dp, putih berborder, label aksesibilitas wajib.
- **Inputs:** label tetap terlihat, tinggi dasar minimum 52dp, padding horizontal 15dp, border ungu saat fokus. Noneditable opacity 0.6. Input mata uang memiliki awalan Rp, angka tabular 20sp/700, dan pesan validasi Rupiah bulat.
- **Chips:** minimum tinggi 48dp, padding 8dp vertikal/10dp horizontal, latar putih; aktif memakai selected, border ungu, teks primary-ink, dan selected accessibility state.
- **Categories:** header kategori Produk memakai ikon tag dan badge jumlah bertint pastel dari `categoryTone`, dengan judul netral tanpa kotak berbingkai. Jarak atas 16dp memisahkan kelompok; padding atas 8dp dan bawah 4dp menjaga kedekatan dengan produk. Header pemilih produk Kasir tetap netral. Nama dan jumlah produk selalu terlihat. Kartu produk tetap netral.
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

## Kategori produk — 16 Desember 2026

Sesuai enhancement pengguna, header kategori di halaman Produk memakai varian warna pastel stabil dari `categoryTone`. Nama dan jumlah produk tetap ditampilkan; kartu produk tetap netral. Pemilih kategori menampilkan penanda warna, pencarian, jumlah produk, pilihan Semua kategori, dan aksi Tambah kategori. Filter kategori digabung dengan pencarian produk dan pilihan produk nonaktif. Kategori baru dapat disimpan tanpa produk; form produk baru mengikuti kategori yang dipilih. Pemilih produk pada kasir mempertahankan header netral.

### Kartu produk ringkas

Kartu Produk menampilkan nama dan harga dalam satu baris utama, lalu kode dan satuan di bawahnya. Nama maksimal dua baris; harga tetap boleh membungkus agar nominal utuh. Tiga tombol aksi disembunyikan sampai kartu ditekan lama. Hanya satu kartu menampilkan aksi; tekan lama lagi untuk menutup. Aksi aktivasi aksesibilitas juga membuka tombol. Filter/pencarian menutup aksi yang sedang terbuka. Konfirmasi hapus/nonaktif tetap menggunakan alur sebelumnya.

### Penyempurnaan pengelompokan kategori

Header kategori Produk menjadi label bagian, bukan kartu besar yang menyerupai tombol. Ikon tag dan badge jumlah memakai warna kategori yang sama dengan pemilih kategori. Nama panjang dapat membungkus, sementara jumlah tetap utuh. Pada pemilih kategori, jumlah berada di bawah nama; pilihan aktif memakai latar ungu dan tanda centang, sehingga warna kategori bukan satu-satunya petunjuk. Kartu ringkas dan aksi tekan lama tetap berlaku.

### Kelompok produk sebagai satu kesatuan

Setiap kategori pada katalog kini membentuk satu panel: header bertint tersambung langsung ke baris produk putih. Produk dalam kategori yang sama dipisahkan garis tipis, tanpa celah antarkartu. Sudut bawah hanya membulat pada produk terakhir. Jarak 24dp memisahkan kategori berikutnya. Virtualisasi SectionList, filter, serta aksi tekan lama tetap dipertahankan. Ketentuan panel ini menggantikan deskripsi header tanpa kotak di atas.

### Bentuk map bersekat

Referensi pengguna adalah map dokumen bersekat. Setiap kelompok Produk memakai tab nama kategori berwarna di kiri atas, tersambung ke bibir map dan daftar produk. Jumlah produk berada di kanan tab. Border kelompok mengikuti warna kategori; isi tetap putih agar nama dan nominal mudah dibaca. Tab dapat membungkus nama panjang. Pemisahan 24dp dan aksi tekan lama tetap berlaku. Ini menggantikan header panel selebar kelompok sebelumnya.

### Tab kategori

Katalog memakai tab kategori horizontal yang dapat digeser, termasuk Semua. Tab terpilih memakai warna kategori, bobot tebal, dan semantics selected. Satu panel menampilkan hasil tab aktif; pencarian produk dan pilihan nonaktif tetap diterapkan. Cari kategori membuka pencarian dan tambah kategori yang sudah ada. Nama tab panjang dapat membungkus dalam lebar maksimal 240dp; target sentuh minimal 48dp. Ini menggantikan daftar map kategori bertumpuk sebelumnya.

### Tab kategori bertumpuk

Label penuh hanya pada kategori aktif di depan. Sekat kategori lain di bawahnya hanya menampilkan warna, dengan target 48dp dan label aksesibilitas nama kategori. Ketuk sekat untuk mengganti kategori; Cari kategori tetap menyediakan pencarian berdasarkan nama. Sekat dapat digeser horizontal. Ini menggantikan tab dengan semua label terlihat.

### Sekat sejajar

Perbaikan referensi map: tab aktif di kiri, sekat warna lain saling bertumpuk di kanan. Semua bagian bawah sejajar dan tersambung panel. Tidak memakai skew atau offset diagonal. Label aktif dapat membungkus maksimal 60% lebar; sekat lain dapat digeser. Typecheck, lint, build QA, dan screenshot emulator 343dp berhasil. Bukti: product-aligned-stack-343.png.

### Tumpukan label sejajar

Referensi terakhir menggantikan tab berjajar: label kategori aktif berada di depan, maksimal delapan ujung label berwarna bertumpuk dengan pergeseran horizontal 12dp dan dasar sejajar. Ketuk seluruh tumpukan membuka pemilih kategori berdasarkan nama; semua kategori tetap tersedia di sana. Tidak ada target sentuh sempit pada ujung label. Label aktif dapat membungkus. Screenshot QA: product-label-pile-343.png.

### Label aktif ringkas dan pergantian langsung

Label aktif maksimal 42% lebar dan mengikuti panjang teks. Sekat warna lain memakai area sentuh 48dp; bentuknya melampaui area 12dp untuk efek bertumpuk tanpa mempersempit area ketuk. Sekat dapat digeser horizontal dan diketuk langsung. Cari kategori tetap tersedia. Emulator QA 343dp memverifikasi Rokok ke Semua, kategori kosong Alat Tulis, lalu Semua. Rekaman: product-category-switch.mp4; screenshot: product-compact-label-tabs-343.png. Typecheck, lint, dan build QA lulus.

### Sekat berlabel dan transisi

Label nonaktif tampil hingga dua baris di sekat warna yang bertumpuk 12dp. Label aktif tetap ringkas maksimal 42%. Ketuk sekat mengganti kategori langsung. Transisi opacity 220ms memakai native driver, dihentikan sebelum transisi baru, dan dimatikan ketika Reduce Motion aktif. Subscription dibersihkan saat unmount. QA emulator memverifikasi perpindahan kategori dan state kosong. Screenshot product-labeled-stack-343.png dan video product-labeled-stack-switch.mp4. Typecheck, lint, dan build QA lulus; TalkBack dan perangkat fisik belum diuji.

### Urutan tetap dan tab aktif menonjol

Semua tab berada pada urutan tetap; pilihan tidak dipindahkan ke awal. Tab nonaktif tinggi 48dp, aktif 60dp dengan animasi 220ms dan Reduce Motion. Wadah tetap 64dp sehingga panel tidak bergeser ketika status berubah. Label maksimal dua baris, lebar tab 132dp; daftar horizontal dapat digeser. QA 343dp memverifikasi tab kedua aktif di tengah dan perpindahan bolak-balik. Bukti product-raised-tab-343.png dan product-raised-tab-switch.mp4.


## Acuan visual terbaru — 16 Desember 2026

Bagian ini menggantikan ketentuan visual katalog dan palet pada catatan iterasi sebelumnya. Tiga gambar pengguna menjadi acuan: Beranda, Produk, dan Produk saat tekan lama.

- Semua layar memakai token ungu, tinta gelap, latar hampir putih, border lavender tipis, dan kartu putih. Hijau tetap khusus status lunas/offline; amber untuk kasbon; merah untuk aksi destruktif.
- Padding halaman 20dp. Judul 22sp; target sentuh bersama minimal 48dp. Navigasi enam tujuan memakai ikon dan teks ungu saat aktif tanpa kotak latar.
- Beranda memakai kartu penjualan lavender dengan aksi transaksi di dalamnya, satu kartu backup/kasbon, dan statistik dua kolom. Istilah penjualan tetap dipakai karena nilai mencakup kasbon dan bukan penerimaan tunai.
- Produk memakai grid tiga kolom, nama maksimal dua baris, harga merah, serta tab kategori bernama dan berjumlah. Katalog belum menyimpan foto; area gambar menampilkan placeholder nama dengan warna kategori, tanpa foto fiktif.
- Ketuk produk membuka detail. Tekan lama membuka bottom sheet Print, Detail, Edit, Hapus dengan backdrop yang dapat ditutup dan tombol kembali Android. Hapus tetap mengikuti aturan konfirmasi/nonaktif untuk produk terjual.
- Form, detail transaksi, kasbon, laporan, pengaturan, backup, dan printer memakai komponen bersama. Form kerja tetap sheet layar penuh agar validasi dan input panjang tetap tersedia; menu aksi produk saja memakai bottom sheet.

Validasi visual emulator dan perangkat fisik harus dilaporkan terpisah dari typecheck, lint, tes, serta build.

## Beranda dan navigasi — pencocokan referensi

Iterasi ini memusatkan pekerjaan pada gambar `01 · Beranda.png` pengguna: header nama toko dengan satu ikon pengaturan tanpa bingkai, ilustrasi toko SVG berwarna, kartu pendapatan 168dp, tombol transaksi di kiri bawah, panel backup/kasbon 148dp, serta statistik 180dp. Semua data tetap berasal dari toko; nama dan jumlah produk tidak dibuat sama dengan contoh. Label Pendapatan mengikuti referensi dan tetap memakai agregasi total penjualan yang sebelumnya ditampilkan Beranda, bukan konfirmasi pembayaran penyedia.

Bottom tab bar memakai enam tujuan dengan ikon rumah, kalkulator, kotak, pelanggan, struk, dan tren. Label 10sp; ikon 21dp; tanpa latar tab aktif. Aksi Kunci aplikasi tersedia di Pengaturan. Status bar dan gesture bar tetap milik Android sehingga bentuk, waktu, dan ikon sistem bergantung emulator/perangkat.

## Halaman Produk — pencocokan dua gambar pengguna

Header Produk memakai tombol kembali di kiri, judul di tengah, dan keranjang di kanan. Judul merupakan tombol pengelolaan katalog dengan label aksesibilitas; menu ini mempertahankan Tambah produk, Pilih kategori produk, CSV, produk nonaktif, dan cetak massal tanpa menambah toolbar pada layar referensi. Keranjang menuju Kasir, kembali menuju Beranda.

Pencarian tanpa bingkai berada di bawah header. Tab kategori berada pada satu jalur abu-abu 58dp; tab aktif ungu muda tinggi 66dp. Lebar tab sepertiga area yang tersedia; kategori lain tetap dapat digeser. Nama dan jumlah mengikuti data toko.

Grid memakai tiga kolom, margin halaman 16dp, gap kolom 8dp, gap baris 11dp, dan kartu 155dp. Placeholder berwarna 76×78dp menampilkan kata pertama nama produk; model produk belum menyimpan foto. Nama dua baris, nominal merah tanpa spasi setelah Rp. Data riil tetap digunakan, bukan daftar fiktif dari gambar.

Menu tekan lama memakai backdrop gelap dan bottom sheet minimal 252dp, radius atas 24dp, handle abu-abu, serta baris Print, Detail, Edit, Hapus setinggi 48dp. Hapus berwarna merah dan tetap meminta konfirmasi sesuai pemakaian produk dalam transaksi. Tombol kembali Android dan ketukan backdrop menutup menu.

### Koreksi siluet tab aktif

Tab aktif kategori memakai siluet SVG, bukan pil dengan empat sudut membulat. Bagian atas menonjol 8dp dari jalur kategori, sudut atas 20dp, kedua kaki bawah melengkung keluar 14dp, dan garis ungu tidak menutup sisi bawah. Siluet meluas ke tab tetangga tanpa memperkecil target sentuh masing-masing kategori. Jalur abu-abu tetap satu bidang dengan radius 18dp. Ketentuan ini menggantikan bentuk pil aktif pada iterasi sebelumnya.


### Label tab satu baris

Label kategori dan jumlah produk ditampilkan dalam satu baris, misalnya `Alat Tulis (3)` dan `Semua (3)`. Nama panjang memakai ellipsis; label aksesibilitas tetap menyebutkan nama kategori dan jumlah lengkap. Bentuk tab aktif tetap memakai kaki melengkung.

## Kasir — menu radial dan panel swipe, 17 Desember 2026

Sesuai dua referensi terbaru pengguna, layar Kasir memakai lavender pucat, aksen ungu, kartu produk putih membulat, badge hijau berisi jumlah baris/jenis produk, dan panel Total pembayaran di bawah. Jumlah unit tetap terlihat pada tiap produk. Thumbnail masih berupa placeholder paket karena model produk tidak menyimpan foto.

Empat aksi Pilih produk, Catat suara, Custom, dan Scan dipindahkan ke satu floating button plus. Ketuk membuka empat tombol radial; plus berubah menjadi silang. Ketuk silang, area luar, tombol kembali Android, atau salah satu aksi menutup menu. Floating button berada di atas panel pembayaran dan tidak menutup tombol bayar.

Kartu produk memuat nama, satuan/harga, kontrol minus/jumlah/plus, serta subtotal. Ketuk angka membuka input jumlah yang sudah ada. Swipe kiri membuka tombol Hapus; mengetuk thumbnail juga membuka aksi tersebut untuk akses tanpa gesture. Hanya satu aksi swipe terbuka pada satu waktu.

Panel pembayaran dapat digeser ke kiri untuk membuka Kosongkan keranjang. Mengetuk nominal total juga membuka aksi tersebut. Kosongkan tetap meminta konfirmasi; membatalkan mempertahankan keranjang. Geser panel sendiri tidak menghapus apa pun. Tombol Lanjut bayar nonaktif pada keranjang kosong; alur pembayaran dan checkout atomik tetap memakai implementasi sebelumnya.

Sesuai klarifikasi pengguna, hanya warna ikon/label tab Kasir terpilih yang menjadi ungu. Bentuk ikon dan latar tab tetap memakai implementasi existing. Layar lain dan palet global tidak diubah.

Kontrol sentuh berukuran minimal 48dp. Label aksesibilitas tersedia untuk menu radial, thumbnail pembuka aksi, kuantitas, pembayaran, dan tombol hapus/kosongkan. Dukungan TalkBack dan perangkat fisik harus dibuktikan terpisah dari tes kode/emulator.

### Konfirmasi Kosongkan yang dapat dipakai ulang

Aksi Kosongkan memakai `ConfirmationDialog`, komponen UI terpisah dengan judul, pesan, ringkasan opsional, label konfirmasi, callback batal/konfirmasi, dan pilihan gaya destruktif. Modal tanpa ikon menampilkan ringkasan jumlah jenis, unit, serta total keranjang. Batal, backdrop, dan Back Android menutup tanpa mengubah keranjang. Ya, kosongkan menghapus isi keranjang dalam memori; tidak menghapus katalog atau riwayat.

### Validasi iterasi Kasir

Typecheck, lint, 80 tes Node (termasuk batas/ambang swipe), dan build QA mandiri arm64 lulus. Emulator QA terpisah memverifikasi menu radial/Back, pemilihan tiga produk, tambah jumlah, swipe Hapus, swipe panel pembayaran, Batal dan Back konfirmasi, Ya kosongkan, pembukaan Pembayaran tanpa menyimpan transaksi, dan pembukaan Custom. Screenshot 390dp dan 343dp berada di `docs/design/enhancement/cashier-*.png`; modal final tanpa ikon memakai nama `cashier-confirm-clear-no-icon-*`. Foto produk tetap placeholder. TalkBack, pengenalan suara/kamera nyata, dan printer fisik belum diuji pada iterasi ini. Database/PIN aplikasi utama tidak diubah.

## Navigasi Pengaturan — 17 Desember 2026

Header global nama toko beserta tombol Pengaturan/Kunci dihapus dari layar setelah login. Nama toko tetap disimpan untuk profil dan struk. Pengaturan menjadi tujuan ketujuh pada bottom tab bar, sesudah Laporan, dengan ikon pengaturan dan semantics tab terpilih. Halamannya tampil langsung di area konten, bukan modal, sehingga tab bawah tetap tersedia. Aksi Backup pada Beranda menuju tab Pengaturan. Form profil, Backup & restore, dan Kunci aplikasi tetap tersedia. Back Android dari Pengaturan menuju Beranda; pemulihan backup tetap mengembalikan aplikasi ke Beranda.

## Empat tab utama — 17 Desember 2026

Persetujuan terbaru pengguna menggantikan navigasi tujuh tab: bottom tab bar hanya Beranda, Kasir, Produk, dan Riwayat. Setiap tab membagi lebar sama rata, min-height 54dp, ikon 22dp dan label 11sp. Tab aktif berwarna ungu dengan latar lavender tipis. Wadah tetap docked putih dengan border tipis.

Beranda menyediakan ikon Pengaturan di kanan Ringkasan toko, kartu Pelanggan dan Kasbon berdampingan, tautan Laporan pada judul Statistik toko, dan baris Backup di bawah statistik. Pelanggan dan Kasbon membuka daftar pelanggan existing beserta saldo serta detail pembayaran; tidak menambah filter atau mengubah pencatatan kasbon. Laporan dan Pengaturan tetap halaman existing.

Halaman Pelanggan, Laporan, dan Pengaturan berada di bawah Beranda dalam navigasi: tab Beranda tetap aktif, tersedia tombol Kembali ke Beranda, dan Back Android juga kembali ke Beranda. Keempat tab utama tetap tersedia pada halaman tersebut. Keranjang tetap dimiliki shell aplikasi sehingga perpindahan halaman tidak membuang transaksi yang belum diselesaikan. Header nama toko tetap dihapus.

Validasi empat tab: typecheck, lint, 80 tes Node, dan build QA arm64 mandiri lulus. Emulator QA 343dp memverifikasi empat tab, state aktif Beranda pada halaman turunan, akses Pelanggan/Kasbon/Laporan/Pengaturan/Backup, Kunci tersedia, dan kembali ke Beranda. Tampilan Beranda serta Kasir diperiksa pada 343dp dan 390dp. Screenshot berada di `docs/design/enhancement/four-tabs-*.png`. QA build 63 terpasang tanpa reset database/PIN; perangkat fisik dan TalkBack belum diuji pada iterasi ini.

## Pemadatan Beranda dan empat tab

Permintaan pengguna berikutnya memadatkan layout tanpa menghapus akses: padding halaman 16dp, ringkasan/judul dan tanggal satu kelompok dengan gear 48dp, status Offline dipindah ke sudut kanan kartu pendapatan. Kartu pendapatan 140dp dengan ilustrasi 84dp dan tombol transaksi setinggi 48dp. Pintasan Pelanggan/Kasbon menjadi baris horizontal 72dp dengan ikon di kiri. Statistik 132dp; Backup 60dp. Jarak antarkelompok 8–10dp. Bottom tab memakai item minimal 48dp, ikon 20dp, gap ikon/label 3dp, dan padding wadah 4dp vertikal. Data dan jalur navigasi tetap sama; nominal tetap utuh melalui wrapping/penyesuaian ukuran yang sudah tersedia.

Validasi pemadatan: typecheck, lint, build QA mandiri, serta pemeriksaan Beranda/tabbar pada emulator 343dp dan 390dp lulus. Pada skala font emulator saat pemeriksaan, ringkasan hingga Backup terlihat dalam satu layar pada 343dp. Shortcut Pelanggan/Laporan/Pengaturan serta perpindahan Kasir diverifikasi. Screenshot `compact-home-*` dan `compact-tabbar-cashier-*` tersimpan di folder enhancement. QA build 64 terpasang tanpa reset data/PIN. Perangkat fisik dan skala font besar belum diuji pada iterasi ini.

### Posisi Backup pada layar yang lebih tinggi

Konten Beranda memakai `flexGrow: 1`. Spacer fleksibel dengan minimum 10dp berada sebelum Backup, sehingga Backup mengikuti bagian bawah halaman dengan padding bawah 12dp. Ruang sisa berada sebelum bagian utilitas ini, bukan menjadi celah besar di antara Backup dan tabbar. Kartu utama tetap compact. Pada layar pendek atau pembesaran teks, konten tetap dapat di-scroll.

## Transaksi terbaru di Beranda

Bagian setelah statistik menampilkan maksimal tiga transaksi dari hasil `Store.sales()` yang sudah diurutkan berdasarkan waktu pembuatan terbaru. Waktu ditampilkan dengan zona waktu yang tersimpan pada transaksi. Pembatalan/pelunasan berikutnya memperbarui status/saldo, bukan memindahkan urutan pembuatan. Setiap baris memuat nomor, pelanggan, nominal, waktu, dan label Lunas/Kasbon/Dibatalkan. Ketuk membuka detail transaksi existing dengan akses cetak salinan; Lihat semua menuju Riwayat. Ketika kosong, hanya tampil pesan singkat tanpa data fiktif. Komponen berada di `src/ui/RecentSales.tsx`. Backup tetap di bawah halaman; daftar dan pembesaran teks tetap dapat di-scroll.

Validasi Transaksi terbaru: typecheck, lint, 81 tes, dan build QA mandiri lulus. Tes SQLite memori mencakup empat transaksi, batas tiga terbaru, pembatalan yang tidak mengubah urutan pembuatan, saldo setelah pelunasan, dan pembacaan tanpa perubahan data. Emulator QA 343/390dp memverifikasi kondisi kosong, Lihat semua menuju Riwayat, dan akses Backup. Database QA pengguna saat pemeriksaan kosong; tidak dibuat transaksi fiktif di sana. Tampilan berisi transaksi belum diverifikasi pada emulator; semantik datanya diverifikasi melalui tes SQLite. QA build 66 terpasang tanpa reset database/PIN.

## Toolbar Produk yang terlihat langsung

Permintaan pengguna mengembalikan discoverability aksi katalog: Tambah produk (utama ungu) dan Kelola & cetak (sekunder berborder) selalu terlihat dalam satu baris setelah pencarian. Tombol Kategori berada di samping pencarian untuk memilih/mencari/menambah kategori. Kontrol tetap minimal 48dp, label fit satu baris pada layar sempit. Judul Produk menjadi heading biasa, bukan pemicu tersembunyi. Sheet Kelola & cetak tetap menyediakan CSV, produk nonaktif, dan cetak barcode massal. Form, aturan penghapusan, grid tiga kolom, serta bentuk/label tab kategori tidak diubah.

Validasi toolbar Produk: typecheck, lint, build QA, dan pemeriksaan emulator 343/390dp lulus. Tombol Tambah produk membuka form, Kelola & cetak menampilkan Import CSV/Export/Template/produk nonaktif, cetak massal membuka layar pemilihan produk, dan Kategori dapat membuka pencarian serta form kategori baru. Tidak ada perubahan data, export/import file, atau pengiriman ke printer saat uji ini. QA build 67 terpasang tanpa reset database/PIN. Screenshot `product-toolbar-*` dan `product-manage-tools-*` berada di folder enhancement.

## Menu floating Produk

Sesuai arahan pengguna terbaru, toolbar Tambah produk/Kelola & cetak serta tombol Kategori di samping pencarian dipindah ke satu floating button di kanan bawah halaman Produk. Ikon utama paket bertanda tambah membedakannya dari plus di Kasir. Ketuk membuka tiga aksi radial: Tambah produk, Kelola & cetak, dan Pilih kategori produk. Ikon menjadi silang saat terbuka. Back Android, ketukan area luar, atau pemilihan aksi menutup menu. Form, CSV, filter nonaktif, cetak massal, dan pemilih kategori tetap memakai alur existing.

Produk dan Kasir memakai komponen bersama `src/ui/FloatingActions.tsx`, dengan ikon utama dan posisi menu yang dapat berbeda. Kontrol utama 60dp; aksi radial 48dp. Pencarian dan grid Produk mendapat ruang kembali; padding bawah daftar 108dp memungkinkan item terakhir digeser melewati tombol floating. Isi di belakang menu Produk tidak dibaca pembaca layar selama menu terbuka. Pola tutup-menu Kasir dipertahankan melalui komponen yang sama.

Validasi floating Produk: typecheck, lint, 81 tes, dan build QA mandiri lulus. Emulator 343dp memverifikasi tiga aksi Produk, form tambah, pengelolaan CSV, layar cetak massal, kategori, penutupan Back/backdrop, serta regresi empat aksi Kasir, pemilih produk dan Custom. Emulator 390dp memverifikasi ikon utama yang berbeda dan tombol silang kedua menu. Screenshot `product-floating-*` dan `shared-floating-cashier-*` berada di folder enhancement. QA build 69 terpasang tanpa reset database/PIN. Tidak ada produk disimpan, file diexport/import, atau data dikirim ke printer selama pengujian ini; perangkat fisik/TalkBack belum diuji.


### Katalog tanpa foto

- Foto katalog dihapus setelah scan beralih ke OCR. Tambah/edit dan detail produk tidak memiliki alur foto. Grid tetap memakai placeholder nama; keranjang/pemilih produk memakai ikon paket.
- Migrasi schema 5 menghapus setting `productPhoto:*` tanpa mengubah produk, nominal, transaksi, atau PIN. Scan kamera/galeri memakai gambar sementara untuk OCR, tanpa menyimpannya ke database.
- CSV baru memakai enam kolom produk. CSV lama dengan kolom foto tetap didukung; isi foto diabaikan. Backup lama tetap divalidasi dan foto dibuang sebelum restore.

### Modal konsisten

- Detail produk menampilkan identitas, harga, satuan, dan barcode tanpa foto.
- Dialog konfirmasi, pilihan, informasi, dan kegagalan memakai komponen Dialog bersama: latar redup, kartu putih radius 24, judul jelas, teks nyaman, tombol minimum 48, aksi destruktif merah.
- AppAlert mempertahankan callback dan pilihan dialog yang ada, dengan antrean agar pesan berikutnya tidak menimpa konfirmasi aktif.
- Modal form memakai panel membulat, header dan tombol tutup konsisten, konten dapat digulir, serta penutupan tetap diblokir saat busy. Bottom sheet aksi produk mengikuti warna dan jarak yang sama.
- Perubahan belum dijalankan melalui tes, build, atau screenshot sesuai preferensi pengguna saat ini.


### Pembayaran: referensi checkout terbaru

- Pembayaran kembali berupa halaman penuh dengan header kembali sederhana, kartu total lavender, dan metode horizontal.
- Nominal cepat Tunai: uang pas, Rp100.000 dan Rp200.000 bila mencukupi total, tanpa duplikasi; Lainnya memfokuskan input. Metode non-tunai hanya menawarkan nominal total agar tidak melampaui tagihan.
- Ringkasan tanpa garis per baris, pemisah sebelum sisa kasbon; saldo nol hijau. Tombol utama Selesaikan transaksi.
- Validasi kasbon, konfirmasi manual non-tunai, checkout atomik, dan pencegahan submit ganda tetap memakai alur sebelumnya. Belum menjalankan tes, build, atau screenshot sesuai preferensi pengguna.


### Pemilih produk kasir

- Bottom sheet menyesuaikan tinggi isi hingga maksimal 80% layar; pencarian tetap di atas daftar saat digulir.
- Baris produk memuat ikon paket, nama, harga/satuan, kode kecil, dan tombol tambah 48 dp. Kategori menjadi header sederhana dengan jumlah produk.
- Tidak menjalankan tes, build, atau screenshot pada iterasi ini.


### Aturan presentasi modal (berlaku untuk iterasi berikutnya)

Aturan ini menggantikan catatan historis tentang modal form tengah dan batas 80% sebelumnya.

- Form, detail, dan pilihan memakai bottom sheet bersama. Tinggi mengikuti isi, maksimum 85% layar, daftar/form panjang dapat digulir. Handle terlihat, tidak ada ikon X; area luar dan kembali Android menutup sheet kecuali busy.
- Konfirmasi hapus, kosongkan, pembatalan, dan restore tetap dialog tengah. Pesan informasi/error singkat juga boleh berupa dialog tengah.
- Pembayaran dan laporan tetap halaman penuh. `Sheet` menyediakan `payment`/`fullScreen` untuk pengecualian ini.
- `Page` serta list langsung memberi ukuran isi kepada `Sheet`. Susunan khusus boleh memberi `bottomHeight`, tetap dibatasi 85%.
- Gunakan komponen bersama; jangan membuat ulang tampilan modal per fitur. Rincian implementasi dan kewajiban menjaga validasi ada di `AGENTS.md`.


### Pemilih kategori dan satuan

- Pencarian dan aksi tambah tetap di luar daftar yang digulir. Pilihan aktif diletakkan pertama dan diberi centang; kategori menampilkan jumlah produk katalog, termasuk yang nonaktif.
- Nama baru divalidasi dan dipilih untuk form; kategori/satuan tidak ditulis ke database sampai produk disimpan (produk custom: checkout berhasil).
- Bottom sheet mengikuti isi sampai 85% layar, tanpa X. Baris ringkas dengan ikon kecil dan target ketuk minimum 48 dp.


### Riwayat: status dan periode terpisah

- Produk dan Riwayat memakai `ConnectedTabs` bersama: tab aktif tinggi dengan outline menyambung, label satu baris, serta navigasi kiri/kanan saat overflow. Tab nonaktif Riwayat netral.
- Status Riwayat: Semua, Lunas, Kasbon, Dibatalkan. Angka mengikuti pencarian dan periode sebelum filter status. Dibatalkan mengalahkan saldo; Kasbon berarti saldo tersisa saat ini.
- Periode: Hari ini, Minggu ini (Senin–Minggu), Bulan ini, atau satu tanggal dari kalender bottom sheet. Daftar selalu dikelompokkan per tanggal tersimpan (`local_day`), bukan dihitung ulang dari timestamp transaksi.
- Rentang hari memakai tanggal lokal perangkat saat ini; perhitungan kalender memakai UTC untuk aritmetika tanggal tanpa pergeseran DST. Tidak ada perubahan data transaksi.
- Typecheck dan lint lolos; tes, build, screenshot, dan validasi perangkat belum dijalankan pada iterasi ini.


### Riwayat ringkas dan rentang tanggal

- Header pencarian tanpa label berulang, tab status versi compact (54 dp, Produk tetap 72 dp), dan filter periode kecil. Kartu transaksi diringkas menjadi nama/total, nomor transaksi, lalu jam/metode/status; sisa kasbon digabung ke label status.
- Rentang tanggal menggantikan pemilihan satu tanggal. Kalender bottom sheet memiliki tanggal mulai/akhir, sorotan rentang, dan tombol Terapkan; tanggal akhir sebelum mulai ditolak. Memilih hari yang sama menampilkan satu hari.
- Filter memakai batas inklusif pada `local_day` yang tersimpan, tetap digabung dengan pencarian dan status. Tidak mengubah data transaksi atau perhitungan pembayaran.


### Laporan ringkas

- Header menampilkan rentang terpilih dan ekspor CSV. Preset hari/minggu/bulan tetap memakai rentang laporan sebelumnya hingga hari ini. Rentang kustom memakai `DateRangePicker` bersama dengan Riwayat.
- Jenis laporan memakai ConnectedTabs compact. Ringkasan penerimaan bersih dan empat metrik dipadatkan; arti kasbon terkini serta perbedaan kejadian penjualan/pembayaran/pembatalan tetap dijelaskan.
- Grafik tetap dapat dibuka/tutup. Rincian memakai baris ringkas; baris yang punya penjualan membuka detail langsung. Ekspor, query, perhitungan uang, dan data transaksi tidak diubah.


### Grafik utama laporan

- Grafik & ringkasan menampilkan batang penjualan harian dan 5 produk terlaris. Grafik harian memakai penjualan aktif termasuk kasbon, bukan uang diterima; pembatalan dikecualikan. Maksimal 31 batang; rentang panjang diringkas per beberapa hari dengan label eksplisit. Hari tanpa penjualan tetap tampil nol. Ketuk batang untuk nominal dan jumlah transaksi tepat.
- Produk terlaris diurutkan berdasarkan kuantitas, lalu nominal, nama, dan ID untuk hasil stabil. Data memakai snapshot baris transaksi aktif; nama sama dengan ID berbeda tidak digabung. Satuan berbeda dipisahkan. Tidak membaca stok atau menambah pengelolaan persediaan.
- Grafik khusus jenis laporan lain tetap tersedia. Donat ringkasan juga memakai transaksi aktif dan tetap menjelaskan kasbon awal sebagai piutang. Perhitungan transaksi, query laporan, serta CSV tidak diubah.


### Pengaturan ringkas

- Ringkasan toko di atas, lalu kelompok Toko dan Keamanan Data dengan baris menu konsisten. Profil/struk diedit dalam bottom sheet; penyimpanan empat field tetap atomik melalui transaksi yang sama.
- Backup/restore dan kunci aplikasi memakai alur sebelumnya. Waktu backup/restore serta informasi batas PIN tetap terlihat. Komponen dipisah menjadi Settings, SettingsRow, dan StoreProfileForm.


### Profil toko & struk

- Form dipisah menjadi informasi toko dan pesan struk, input lebih padat dengan placeholder. Nama wajib, alamat/telepon/pesan tetap opsional. Pratinjau identitas struk dapat dibuka tanpa menyimpan atau mencetak.
- Tombol simpan berada pada footer tetap milik Sheet, terpisah dari konten gulir. Tinggi footer ikut pengukuran panel dan batas 85%; backdrop tetap diam. Penyimpanan tetap satu transaksi database, dengan guard ketukan ganda.


### Template produk CSV tanpa foto

- Template/ekspor memakai kode, nama, kategori, barcode, satuan, dan harga. Kolom foto CSV lama diabaikan; tidak dimuat ke preview atau disimpan.
- Import tetap atomik dengan validasi produk/barcode/harga. Batas file 32 MiB tetap dipertahankan untuk kompatibilitas CSV lama.
- Restore backup lama memvalidasi format serta batas foto, lalu mengabaikannya. Teks setting biasa tetap dibatasi seperti sebelumnya.

### Warna aplikasi

- Pengaturan > Tampilan > Warna aplikasi menyediakan preset, kode HEX, pratinjau primary/primary-ink, dan reset draft ke ungu default. Tema berubah setelah disimpan; primary-ink tidak diedit terpisah.
- Tombol, ikon aktif, tab, ilustrasi, style bersama, dan grafik memakai context tema. Accent surface mengikuti primary; warna status keuangan/kategori tetap dibedakan. Tidak ada remount shell atau perubahan keranjang/PIN dari aksi warna.
- Primary harus cukup gelap untuk kontras putih minimum 4.5:1. Setting primary ikut backup, dibaca pada startup, dan diterapkan lagi setelah restore. Warna default dipakai bila setting hilang/tidak valid.
- Regresi token warna ditambahkan; belum dijalankan pada perangkat atau melalui tes aplikasi.


### Respons katalog setelah import besar

- Dataset contoh pengguna berisi 877 produk, 18 kategori, tanpa foto. Snapshot produk/kategori di-cache berdasarkan revisi aplikasi; membuka modal tidak mengulang query daftar. Revisi tetap diperbarui setelah mutasi dan refresh foreground.
- Grid memakai kartu memoized, callback pilih stabil, serta batch/window render lebih kecil. Form edit memoizes katalog, satuan, kategori, kode, serta konflik input. Query dan cache foto telah dihapus.
- Validasi database saat simpan tetap berjalan. Tidak mengimpor fixture ke database pengguna atau mengubah produk/transaksi saat investigasi. Perbaikan belum diprofil di perangkat, sehingga tidak mengklaim angka peningkatan waktu render.


### Scan kemasan OCR offline

- Foto kemasan membuka kamera internal CameraX. ML Kit Text Recognition Latin 16.0.1 beserta model berada di APK; tidak membutuhkan unduhan model. MediaPipe dan MobileNet tidak digunakan lagi.
- Kamera membaca tulisan maksimal satu frame sekaligus setiap minimal 500 ms. Kamera mengambil maksimal lima baris utama berdasarkan ukuran tulisan, lalu menutup otomatis setelah sekitar tiga detik tanpa syarat bacaan stabil; panel OCR mentah yang dapat digulir ditampilkan di scanner, tanpa tombol Cari produk. Galeri memakai OCR yang sama; foto katalog tidak disimpan.
- Teks dicocokkan dengan nama produk aktif, maksimal lima kandidat. Kasir memeriksa nama, varian, ukuran, dan harga sebelum memilih; tidak ada penambahan otomatis. Barcode dan pencarian manual tetap tersedia.
- Tidak ada perubahan database atau PIN. Rincian heuristik dan skenario manual ada di `docs/PACKAGING_SCAN.md`. Akurasi dan performa perangkat fisik belum diukur.

### Feedback tombol dan loading

Tombol bersama memakai radius 12 dp, border aksen 1,5 dp, tinggi sentuh minimal 48 dp, dan warna tekan yang lebih tegas. Transisi tekan 90 ms dan lepas 160 ms memakai native driver, skala 0,98 serta perpindahan 1 dp; Reduce Motion mematikan transform. Tombol sekunder tetap putih dengan border aksen; aksi destruktif tetap merah. Loading mempertahankan label tombol dan mengunci aksi, dengan indikator di area ikon. Form produk menampilkan placeholder field selama persiapan, tanpa persentase atau waktu tunggu buatan.


### Kartu katalog tanpa placeholder

Kartu katalog hanya menampilkan nama dua baris, status nonaktif bila ada, dan harga.
Kotak gambar/placeholder berwarna dihapus. Grid tiga kolom dan aksi ketuk tetap
dipertahankan; tinggi minimum kartu 94 dp dengan padding 10 dp.


### Katalog berupa daftar produk

Arah daftar ringkas menggantikan grid tiga kolom dan kartu tanpa placeholder.
Setiap baris memakai latar putih, nama maksimal dua baris di atas, kode lebih redup
di bawah kiri, serta harga berwarna tema dan satuan di kanan. Pemisah tipis
membatasi baris; pilihan aktif memakai tint tema. Status nonaktif tetap terlihat.
Tinggi minimum 84 dp dengan padding vertikal 14 dp. Harga/satuan dapat membungkus
ketika ruang atau ukuran font membutuhkan. Pencarian, tab kategori, virtualisasi,
serta menu aksi ketuk tetap memakai alur yang sama. Tidak ada foto/placeholder.

Validasi daftar produk: format, lint, typecheck, dan build APK QA offline arm64
berhasil (build 88). Tampilan perangkat belum diuji; APK tidak dipasang.


### Panel OCR mentah pada scanner

Scanner menampilkan hasil OCR mentah dari frame terbaru dalam panel gulir terbatas
120 dp atau 18% tinggi layar. Hasil kandidat tetap memakai tulisan utama. Kamera
tetap menutup otomatis sekitar tiga detik. Teks tidak disimpan ke database/log.


### Kandidat dari seluruh bacaan sesi OCR

Selama tiga detik, setiap bacaan utama disimpan sementara dan dicocokkan terpisah.
Hasil awal yang benar tidak lagi tertimpa frame selanjutnya. Kandidat digabung tanpa
duplikat; jumlah bacaan yang mendukung dan posisi terbaik menentukan urutan. Maksimal
lima kandidat ditampilkan. OCR mentah tetap menampilkan frame terbaru. Tidak ada
penyimpanan teks ke database/log, perubahan durasi scan, atau penambahan otomatis.
