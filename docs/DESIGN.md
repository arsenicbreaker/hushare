---
version: alpha
name: Hushare
description: Karakter 3D glossy yang imut di atas warna solid, tanpa gradasi. Kaca cuma dipakai di benda yang melayang.
colors:
  primary: "#4B2BD6"
  deep: "#33199F"
  ground: "#FBFAF8"
  backdrop: "#F3F1EC"
  ink: "#17141F"
  soft: "#5A5663"
  lilac: "#CFC2FF"
  sun: "#FFC22E"
  mint: "#7FE0BD"
  sky: "#8FD2FF"
  control: "#878390"
  white: "#FFFFFF"
  bad: "#B3152A"
typography:
  hero:
    fontFamily: Rubik
    fontSize: 68px
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: -0.035em
  title:
    fontFamily: Rubik
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: -0.03em
  amount:
    fontFamily: Rubik
    fontSize: 66px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.045em
  body:
    fontFamily: Rubik
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.47
  label:
    fontFamily: Rubik
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.2
  small:
    fontFamily: Rubik
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.47
rounded:
  button: 999px
  input: 20px
  sheet: 36px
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
    rounded: "{rounded.button}"
    padding: 15px
    height: 54px
  button-quiet:
    backgroundColor: "{colors.white}"
    textColor: "{colors.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.button}"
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

Sumbernya `apps/web/src/app/globals.css`, `landing.css`, dan `docs/docs.css` per 29 Desember 2026. Yang belum ada di kode diberi tanda **Usulan**.

## Overview

Hushare terasa seperti mainan mengilap di atas kertas polos, buat ngasih kado. Karakternya yang ramai, latarnya tenang. Bukan aplikasi trading, dan bukan aplikasi kripto gelap dengan warna neon.

Tokoh utamanya **Hush**, yaitu logo Hushare yang punya wajah, tangan, dan kaki. Temannya Ani, Budi, Citra, dan Maya: manusia balok dengan kepala besar. Semuanya **glossy** seperti permen atau mainan vinil: pantulan cahaya yang tajam, tepi yang menyala, rambut pilin, dan kancing baju.

Satu layar punya satu pekerjaan utama. Cuma ada tema terang.

## Colors

- **Violet** `#4B2BD6`: logo, tombol utama, ubin ikon, dan layar momen kado. **Deep** `#33199F` jadi warna violet yang lebih gelap.
- **Ground** `#FBFAF8`: latar aplikasi. Halaman perkenalan putih, dengan ubin `#F7F6F2`. **Lilac** `#CFC2FF`: kartu saldo dan penanda yang belum aktif.
- **Sun** `#FFC22E`, **Mint** `#7FE0BD`, **Sky** `#8FD2FF`: bidang di belakang karakter. Sun juga jadi tombol utama di atas violet.
- **Ink** `#17141F`: teks. **Soft** `#5A5663`: teks bantu. **Control** `#878390`: tepi kolom isian.
- **Bad** `#B3152A`: kesalahan dan peringatan uang saja.

Teks di atas Sun, Mint, Sky, dan Lilac selalu Ink. Status selalu punya kata, bukan warna saja.

## Typography

Semua teks memakai **Rubik**, huruf yang sudutnya tumpul. Next.js menyajikannya dari server sendiri, jadi Google nggak menerima data pengunjung.

- Judul memakai tebal 700 dengan jarak huruf rapat. Judul perkenalan memakai tebal 500, 68 px di desktop dan 44 px di ponsel.
- Teks antarmuka memakai huruf kapital di awal kalimat saja.
- Lebar paragraf maksimal 62 karakter.
- Teks terkecil 13 px di bagian bawah halaman dan kode acak, serta 12 px di menu bawah (`.capsule a`).

## Layout

Aplikasinya bergaya aplikasi ponsel di semua ukuran layar, karena nanti dijadikan aplikasi mobile. Isinya satu kolom selebar maksimal 520 px di tengah, dengan jarak tepi 20 px. Di layar yang lebih lebar, kolom itu berdiri di atas **Backdrop** `#F3F1EC` yang warnanya selalu tetap, juga waktu aplikasinya jadi violet atau berganti warna di tur pembuka. Halaman perkenalan (`/`) tetap halaman web biasa.

**Menu.** Berupa kapsul kaca bening di bawah, di ponsel dan di desktop (Home, Gifts, Wallet, Account) dengan tombol tambah bulat warna Sun terpisah di kanannya, buat bikin kado. Waktu ditekan, gelembungnya membesar sedikit keluar dari kapsul, lalu bisa digeser ke menu lain dan terbuka waktu dilepas (`components/tabs.tsx`). Halaman di belakangnya makin buram ke arah bawah layar: 100% di tepi bawah, 0% di atas menu. Halaman yang punya tombol sendiri di bawah (bikin, patungan, buka, detail kado) nggak menampilkan menu. Halaman perkenalan (`/`) dan dokumentasi (`/docs`) punya kepala sendiri (`components/site.tsx`): logo di kiri, Developers, Resources, dan Docs di tengah, lalu ikon X, "Log in", dan "Open the app" di kanan. Di ponsel isinya masuk ke satu tombol menu yang membuka satu halaman penuh: satu baris per tujuan, dengan tombol utama di bawah.

**Pasang aplikasi.** Di atas kepala halaman bermenu ada pita putih: tombol X, ikon Hushare, dan "Install app". Chrome dan Edge langsung menampilkan jendela pasangnya; di browser lain muncul lembar dari bawah berisi langkahnya (`components/install.tsx`). Setelah ditutup, pilihannya tetap ada di Account. Pita ini hilang kalau aplikasinya sudah terpasang.

**Pembuka dan tur.** Membuka `/app` menampilkan Hush di layar violet sebentar. Orang yang belum punya akun lalu melihat empat slide (Next, Next, Next, Get started) dengan satu karakter tiap slide. Slide bisa digeser atau dilewati dengan "Skip", dan tampil sekali per tab.

**Layar.** Semua langkah berisi satu pertanyaan, mengisi kolom tanpa bingkai, dan tombol utamanya menempel di bawah. Kemajuan ditunjukkan lima potongan kecil.

| Halaman | Yang pertama terlihat |
| --- | --- |
| Perkenalan (`/`) | "Gift stocks together, quietly", tombol "Wrap a gift", Hush dan teman-temannya. Di bawahnya: ubin fitur, layar aplikasi asli, cara kerja, cerita, detail, ide ucapan, tanya jawab. Gayanya di `landing.css`, layarnya di `public/screens` |
| Dokumentasi (`/docs`) | Judul halaman, daftar isi di kiri, bagian halaman ini di kanan. Di ponsel daftar isinya terlipat di bawah menu. Gayanya di `docs.css`, isinya di `src/docs` |
| Tur pembuka | "Wrap a stock" dan tombol "Next" |
| Pintu masuk aplikasi | "Welcome to Hushare", tiga cara masuk |
| Home | Kado yang menunggu, saldo tertutup, ubin "Wrap a gift" |
| Bikin kado | Satu pertanyaan, lima layar |
| Patungan | "Chip in for Maya", nominal besar, hasil cek tujuan |
| Buka kado | Kartu ucapan, lalu tombol "Unwrap" |
| Halaman kado | Jumlah pemberi, lalu satu tindakan yang paling berguna |
| Proof | Daftar nilai yang tersimpan di jaringan, dengan siapa yang bisa membacanya |

## Elevation & Depth

Semua bidang memakai satu warna solid. Kartu berwarna putih dengan garis tepi tipis (`--shine`) dan bayangan kecil (`--lift`). Nggak ada gradasi warna atau bayangan berwarna. Pantulan cahaya cuma dipakai di menu bawah dan tombol. Benda yang melayang (dropdown, kartu isi kado) sedikit tembus pandang dan memburamkan yang ada di belakangnya (`--frost`). Menu bawah itu kaca bening, bukan kaca buram: isi halaman di belakangnya tetap kelihatan (`--clear`), dan ada pantulan cahaya yang diam di sepanjang tepinya. Di Chrome dan browser sejenis, tepinya juga membelokkan dan memantulkan yang ada di belakangnya (`components/glass.tsx`). Safari dan Firefox nggak bisa bagian itu, sisanya sama. Nama menu punya cahaya putih tipis supaya tetap kebaca.

Semua tombol di aplikasi memakai kaca yang sama, seperti liquid glass di iOS. Tombol utama kacanya berwarna, tombol lain (kembali, bantuan, pilihan kecil, angka, dropdown) bening. Tombol yang mati tetap datar. Landing dan dokumentasi tetap memakai tombol berwarna solid. Kartu biasa nggak memburamkan apa pun, supaya ponsel tetap lancar.

Kalau orang mengaktifkan kurangi transparansi, kacanya jadi putih penuh.

## Shapes

Tombol, menu, dan pilihan kecil berbentuk pil. Kolom isian 20 px, kartu 26 sampai 32 px, lembar tur pembuka 36 px. Karakternya tetap balok yang sudutnya tumpul.

## Motion & Micro-interaction

Satu momen besar: **tutup kotak terbang** (0,95 detik), lalu kartu berisi jumlah lembar naik dari dalam (0,9 detik). Mulai cuma setelah isi kado berhasil dibaca.

- Gerak memakai kurva iOS `cubic-bezier(0.32, 0.72, 0, 1)`. Gelembung menu dan centang sedikit memantul.
- Di halaman perkenalan semua karakter dan hiasan bergerak patah-patah seperti film boneka, sekitar 11 gambar per detik (`components/live.tsx`). Di aplikasi gambarnya masuk sekali lalu diam.
- Di halaman perkenalan, judul muncul kata per kata dari balik garisnya sendiri (`components/reveal.tsx`), waktu halaman dibuka atau judulnya masuk layar. Isi menu muncul dengan cara yang sama, baris demi baris.
- Layar langkah masuk dari kanan (0,42 detik). Tombol kaca membesar sedikit lalu memantul saat ditekan. Karakter melompat masuk, dan hiasan kecil jatuh saat kado terbuka.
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

**Tombol.** Tinggi 54 px, versi kecil 46 px, berbentuk pil. Tombol utama violet, tombol kedua putih. Di halaman perkenalan tombolnya Ink dan krem. Di atas violet, tombol utamanya Sun. Tombol mati saat proses berjalan, dan nama tahapnya tampil di atasnya.

**Karakter.** Dipasang lewat `Toy` dan `Door` di `components/toy.tsx`. Cuma hiasan, jadi dilewati pembaca layar. Sumber 3D dan cara merendernya ada di `design/toys/`. Jangan pakai karakter dari tempat lain.

**Ikon.** Semua dari `components/icons.tsx`: bidang 32 px, lapis belakang tembus 40%, lapis depan padat, garis tebal berujung bulat. Ubinnya violet dengan ikon putih. Ikon ini milik proyek dan dipertahankan apa adanya, jangan diganti karakter atau paket ikon lain.

**Dropdown.** Kolom putih yang membuka menu di dekatnya, di atas atau di bawah sesuai ruang. Baris terpilih berwarna violet dengan centang. Semua dropdown memakai `components/select.tsx`, bukan bawaan browser.

**Pilihan.** Daftar berkelompok seperti Pengaturan iOS: satu bidang, garis pemisah, dan centang di baris yang dipilih.

**Koin saham.** Koin kaca berwarna dengan logo timbul, satu untuk masing-masing dari 1.752 saham dan reksa dana. Nggak ada tulisan tambahan di koin. Kode saham dan kata "testnet mock" ada di teks sebelahnya. Warnanya diambil dari logo. Empat koin satu rak ada di satu file `coins/<rak>.webp`. Rak memang publik, jadi server nggak tahu saham mana yang dipilih. Cara membuatnya ada di [design/coins](../design/coins/README.md). Halaman perkenalan dan Help menampilkan keterangan bahwa Hushare nggak berafiliasi. Sumber logo ada di [ATTRIBUTION.md](ATTRIBUTION.md).

**Ubin tindakan.** Dua ubin di bawah saldo: utama (`Wrap a gift`) memakai Sun `#FFC22E` (`.tile.main`), dan sekunder (`Receive a gift`) memakai Mint `#7FE0BD` (`.tile`).

**Panel.** Satu panel buat satu urusan. Jangan taruh panel di dalam panel.

**Kotak kado.** Dua gambar bertumpuk, `gift-base.webp` dan `gift-lid.webp`, supaya tutupnya bisa bergerak. Isi kado cuma tampil saat terbuka.

**Kartu ucapan.** Empat gambar: Birthday, New Year, Wedding, Thank you. Tiap kartu punya adegan 3D dan warna latarnya sendiri. Keempatnya ada di satu file `cards.webp`, supaya server nggak tahu kartu mana yang dipilih.

**Nominal.** Angka 66 px di tengah, mengecil ke 46 px kalau panjang. Di bawahnya ada pilihan cepat dan tombol angka sendiri, jadi keyboard ponsel nggak menutupi layar. Mengetik dengan keyboard komputer tetap bisa.

**Saldo.** Tertutup sebagai `$•••` sampai diklik.

**Tahap dan kesalahan.** Muncul di dekat tombol yang diklik dan dibacakan pembaca layar.

**Salin link.** Tombol berubah jadi "Copied". Kalau browser menolak, link muncul di kolom buat disalin manual. Link kado selalu ditemani peringatan bahwa link itu kunci.

**Cek tujuan.** Kalimat pendek di layar patungan. Kalau nggak cocok, warnanya Bad dan tombol patungan mati. Tombolnya juga mati selama pengecekan.

**Tabel bukti.** Kode acak memakai huruf 13 px dan boleh terpotong ke baris baru. **Usulan:** di ponsel, ringkas jadi beberapa karakter awal dan akhir.

## Logo

Kotak kado violet dengan pita telinga dan lubang kunci di tengah. Artinya kado yang isinya terkunci sampai dibuka.

| File | Dipakai buat |
| --- | --- |
| `apps/web/public/logo.svg` | Logo dengan nama, di latar terang |
| `apps/web/public/logo-white.svg` | Logo dengan nama, di latar violet |
| `apps/web/public/logo-mark.svg` | Kadonya saja, satu warna (footer situs publik) |
| `apps/web/public/icon-192.png`, `icon-512.png`, `icon-1024.png` | Ikon PWA, logo README, foto profil, dan toko aplikasi |
| `apps/web/src/app/icon.svg` | Ikon tab |
| `apps/web/src/app/apple-icon.png` | Ikon layar utama iPhone |

Jangan diubah warnanya atau dipisah dari lubang kuncinya.

## Do's and Don'ts

- Pakai satu gambar utama per layar: karakter, kotak kado, atau kartu.
- Jangan taruh dua pertanyaan di satu layar.
- Tunjukkan yang tetap publik di tempat orang mengambil keputusan.
- Jangan pakai grafik harga, warna hijau-merah naik turun, atau bahasa untung rugi.
- Logo perusahaan cuma ada di koin saham.
- Jangan pakai emoji sebagai ikon.
- Jangan buka tutup kotak sebelum kadonya benar-benar berpindah.
