---
version: alpha
name: Hushare
description: Kaca obsidian di atas latar mutiara yang terang, dengan rasa aplikasi iOS. Warna cuma ada di logo koin saham.
colors:
  primary: "#1C2428"
  ground: "#EEF2F4"
  ink: "#0C1114"
  soft: "#49545B"
  muted-title: "#66747C"
  control: "#76828A"
  white: "#FFFFFF"
  bad: "#A3131F"
typography:
  hero:
    fontFamily: Inter
    fontSize: 84px
    fontWeight: 700
    lineHeight: 0.98
    letterSpacing: -0.05em
  title:
    fontFamily: Inter
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: -0.03em
  amount:
    fontFamily: Inter
    fontSize: 66px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.055em
  body:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.47
  label:
    fontFamily: Inter
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.2
  small:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.47
rounded:
  key: 16px
  input: 18px
  list: 26px
  panel: 28px
  screen: 40px
  pill: 999px
spacing:
  sm: 8px
  md: 14px
  lg: 20px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 15px
    height: 54px
  button-quiet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 15px
    height: 54px
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: 14px
    height: 54px
---

# Desain Hushare

Sumbernya `apps/web/src/app/globals.css` per 27 Desember 2026. Yang belum ada di kode diberi tanda **Usulan**.

## Overview

Hushare terasa seperti aplikasi iOS buat ngasih kado. Bukan aplikasi trading, dan bukan aplikasi kripto gelap dengan warna neon.

Acuannya gaya pemilik proyek di **Teknify** dan **Payung**: kaca obsidian, menu kapsul, ikon dua lapis, dan huruf tebal yang rapat. Bedanya, latar Hushare **terang**. Obsidian dipakai buat benda yang bisa ditekan dan buat kotak kado, bukan buat latar.

Tokoh utamanya **kotak kado obsidian** berpita putih, hasil render 3D. Satu layar punya satu pekerjaan utama. Cuma ada tema terang.

## Colors

Antarmukanya hitam, putih, dan abu-abu, termasuk kartu ucapan. Warna lain cuma ada di logo perusahaan pada koin saham, dan merah buat kesalahan dan peringatan uang.

- **Ground** `#EEF2F4`: latar, ditutup gambar sutra mutiara `pearl.webp`.
- **Obsidian** `#46535A` ke `#0D1214`, dengan kilap di tepi atas: tombol utama, menu, ubin ikon, tanda centang.
- **Kaca putih** 54% sampai 80%, buram 26 px: panel, layar, dan kartu.
- **Ink** `#0C1114`: teks dan garis fokus.
- **Soft** `#49545B`: teks bantu.
- **Muted title** `#66747C`: baris kedua judul besar saja.
- **Control** `#76828A`: garis tepi kolom isian.
- **Bad** `#A3131F`: kesalahan dan peringatan uang.

Kontras di titik tergelap latar (`#C9D2DB`): Ink 12,4:1, Soft 5,1:1, Bad 5,1:1, Muted title 3,2:1 (cukup buat judul besar, minimal 3:1). Control di atas putih 3,9:1. Status selalu punya kata, bukan warna saja.

## Typography

Perangkat Apple memakai **San Francisco**, sisanya **Inter**. Next.js menyajikan Inter dari server sendiri, jadi Google nggak menerima data pengunjung.

- Judul memakai tebal 700 dengan jarak huruf rapat. Judul perkenalan mengecil dari 84 px sampai 44 px.
- Teks antarmuka memakai huruf kapital di awal kalimat saja.
- Lebar paragraf maksimal 62 karakter.
- Teks terkecil 13 px di bagian bawah halaman dan kode acak, serta 11 px di menu bawah.

## Layout

Lebar isi maksimal 1160 px, dengan jarak tepi 4% dan minimal 20 px.

**Menu.** Di ponsel berupa kapsul mengambang di bawah (Home, Gifts, Wallet, Account) dan tombol tambah bulat buat bikin kado. Di layar 760 px ke atas kapsulnya pindah ke atas. Halaman yang punya tombol sendiri di bawah (bikin, patungan, buka, detail kado) nggak menampilkan menu di ponsel. Halaman perkenalan (`/`) punya kepala sendiri tanpa menu aplikasi.

**Layar.** Semua langkah selebar maksimal 440 px, satu pertanyaan, dan tombol utama menempel di bawah. Di ponsel (sampai 520 px) layar mengisi halaman tanpa bingkai. Kemajuan ditunjukkan lima potongan miring 22 derajat.

**Home, Wallet, dan Account** jadi dua kolom di 980 px ke atas.

| Halaman | Yang pertama terlihat |
| --- | --- |
| Perkenalan (`/`) | "Gift stocks together, quietly", tombol "Open the app", kotak kado 3D |
| Pintu masuk aplikasi | "Welcome to Hushare", tiga cara masuk |
| Home | Kado yang menunggu, saldo tertutup, ubin "Wrap a gift" |
| Bikin kado | Satu pertanyaan, lima layar |
| Patungan | "Chip in for Maya", nominal besar, hasil cek tujuan |
| Buka kado | Kartu ucapan, lalu tombol "Unwrap" |
| Halaman kado | Jumlah pemberi, lalu satu tindakan yang paling berguna |
| Proof | Tabel tiga kolom |

## Elevation & Depth

Kedalaman datang dari kaca: garis terang di tepi atas, garis tipis di dalam, latar yang buram, dan satu bayangan lembut. Teks yang lewat di belakang tombol bawah ikut buram. Kalau orang mengaktifkan kurangi transparansi, kacanya jadi warna penuh.

## Shapes

Semuanya bulat: pil buat tombol dan menu, 40 px buat layar, 28 px buat panel, 26 px buat daftar, 18 px buat kolom isian, 16 px buat tombol angka. Ubin ikon bersudut 27% seperti ikon aplikasi. Kemiringan 22 derajat dipakai di logo, penanda kemajuan, dan kilap tombol.

## Motion & Micro-interaction

Satu momen besar: **tutup kotak terbang** (0,95 detik), lalu kartu kaca berisi jumlah lembar naik dari dalam (0,9 detik). Mulai cuma setelah isi kado berhasil dibaca.

- Gerak memakai kurva iOS `cubic-bezier(0.32, 0.72, 0, 1)`. Gelembung menu dan centang sedikit memantul.
- Layar langkah masuk dari kanan (0,42 detik). Tombol mengecil ke 96% saat ditekan.
- Proses yang lama menampilkan nama tahap yang sedang berjalan. Jangan pakai persentase palsu.
- Kalau `prefers-reduced-motion` aktif, semua ini dimatikan. Nggak ada suara.

## Voice & Content Strategy

Hangat, pendek, dan jujur. Sebut yang terjadi pada uang orang.

| Pakai | Jangan |
| --- | --- |
| "Wrap it" | "Submit" |
| "Add to the gift" | "Contribute to pool" |
| "Your money is still yours" | "Transaction reverted" |
| "Only you can see that number" | "FHE encrypted euint64" |
| "What Hushare does not hide" | "100% anonymous" |

Setiap layar memuat keterangan bahwa saham ini tiruan dan nggak bernilai.

## Components

**Tombol.** Tinggi 54 px, dan pil kecil minimal 44 px. Tombol utama obsidian, tombol kedua kaca putih. Di atas bidang gelap, tombolnya putih. Fokus keyboard memakai garis Ink 3 px. Tombol mati saat proses berjalan, dan nama tahapnya tampil di atasnya.

**Ikon.** Semua dari `components/icons.tsx`: bidang 32 px, lapis belakang tembus 40%, lapis depan padat, garis tebal berujung bulat. Jangan campur dengan paket ikon lain.

**Dropdown.** Pil putih yang membuka menu kaca di dekatnya, di atas atau di bawah sesuai ruang. Baris terpilih berwarna obsidian dengan centang. Semua dropdown memakai `components/select.tsx`, bukan bawaan browser.

**Pilihan.** Daftar berkelompok seperti Pengaturan iOS: satu bidang, garis pemisah, dan centang di baris yang dipilih.

**Koin saham.** Koin obsidian 3D dengan logo perusahaan berwarna asli, tanpa tulisan. Kode saham dan kata "testnet mock" ada di teks sebelahnya. Semua koin ada di satu file `coins.webp`, supaya server nggak tahu saham mana yang dipilih. Halaman perkenalan dan Help menampilkan keterangan bahwa Hushare nggak berafiliasi. Sumber logo ada di [ATTRIBUTION.md](ATTRIBUTION.md).

**Ubin tindakan.** Dua ubin di bawah saldo. Yang utama obsidian.

**Panel.** Satu panel buat satu urusan. Jangan taruh panel di dalam panel.

**Kotak kado.** Dua gambar bertumpuk, `gift-base.webp` dan `gift-lid.webp`, supaya tutupnya bisa bergerak. Isi kado cuma tampil saat terbuka.

**Kartu ucapan.** Empat gambar: Birthday, New Year, Wedding, Thank you. Semuanya benda 3D obsidian dan putih di atas latar mutiara, sebahan dengan kotak kado. Keempatnya ada di satu file `cards.webp`, supaya server nggak tahu kartu mana yang dipilih.

**Nominal.** Angka 66 px di tengah, mengecil ke 46 px kalau panjang. Di bawahnya ada pilihan cepat dan tombol angka sendiri, jadi keyboard ponsel nggak menutupi layar. Mengetik dengan keyboard komputer tetap bisa.

**Saldo.** Tertutup sebagai `$•••` sampai diklik.

**Tahap dan kesalahan.** Muncul di dekat tombol yang diklik dan dibacakan pembaca layar.

**Salin link.** Tombol berubah jadi "Copied". Kalau browser menolak, link muncul di kolom buat disalin manual. Link kado selalu ditemani peringatan bahwa link itu kunci.

**Cek tujuan.** Kalimat pendek di layar patungan. Kalau nggak cocok, warnanya Bad dan tombol patungan mati. Tombolnya juga mati selama pengecekan.

**Tabel bukti.** Kode acak memakai huruf 13 px dan boleh terpotong ke baris baru. **Usulan:** di ponsel, ringkas jadi beberapa karakter awal dan akhir.

## Logo

Ikon aplikasi obsidian yang dibungkus pita putih miring 22 derajat. Di tengahnya ada pita kupu-kupu, dan simpulnya lubang kunci. Artinya kado yang isinya terkunci sampai dibuka. Bentuknya sekeluarga dengan ikon Teknify dan Payung.

| File | Dipakai buat |
| --- | --- |
| `apps/web/public/logo.svg` | Logo dengan nama, di latar terang |
| `apps/web/public/logo-white.svg` | Logo dengan nama, di latar gelap |
| `apps/web/public/logo-mark.svg`, `logo-mark-white.svg` | Pita saja, satu warna |
| `apps/web/public/icon-1024.png` | Foto profil dan toko aplikasi |
| `apps/web/src/app/icon.svg` | Ikon tab dan menu |
| `apps/web/src/app/apple-icon.png` | Ikon layar utama iPhone |

Ukuran terkecil 16 px. Jangan diubah warnanya atau dipisah dari lubang kuncinya.

## Do's and Don'ts

- Pakai satu gambar utama per layar: kotak kado, kartu, atau tanda centang.
- Jangan taruh dua pertanyaan di satu layar.
- Tunjukkan yang tetap publik di tempat orang mengambil keputusan.
- Jangan pakai grafik harga, warna hijau-merah naik turun, atau bahasa untung rugi.
- Jangan pakai logo perusahaan asli.
- Jangan pakai emoji sebagai ikon.
- Jangan buka tutup kotak sebelum kadonya benar-benar berpindah.
