---
version: alpha
name: Hushare
description: Kotak kado yang ceria di atas kuning hangat. Ramah, jelas, dan jujur soal privasi.
colors:
  primary: "#4B2BD6"
  primary-dark: "#361BAB"
  ground: "#FFC93C"
  ink: "#24123F"
  soft: "#5D4A7C"
  card: "#FFFDF6"
  white: "#FFFFFF"
  selected: "#F1EDFF"
  line: "#E6DCC4"
  control: "#8A7A9E"
  paper: "#FF7D9C"
  paper-line: "#FFA3B8"
  bad: "#B3123A"
  footer-text: "#E9E0FF"
typography:
  display:
    fontFamily: Gabarito
    fontSize: 56px
    fontWeight: 700
    lineHeight: 1.05
  heading:
    fontFamily: Gabarito
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.05
  shares:
    fontFamily: Gabarito
    fontSize: 44px
    fontWeight: 800
    lineHeight: 1
  body:
    fontFamily: Figtree
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Figtree
    fontSize: 17px
    fontWeight: 700
    lineHeight: 1.2
  small:
    fontFamily: Figtree
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  md: 12px
  message: 14px
  lg: 18px
spacing:
  sm: 8px
  md: 12px
  lg: 18px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: 15px
    height: 48px
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
  button-quiet:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: 15px
    height: 48px
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 30px
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: 12px
    height: 48px
  choice-selected:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  footer:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.footer-text}"
---

# Desain Hushare

Sumbernya `apps/web/src/app/globals.css` per 26 Desember 2026. Yang belum ada di kode diberi tanda **Usulan**.

## Overview

Hushare terasa seperti menerima kado dari teman. Bukan aplikasi trading, dan bukan aplikasi kripto gelap dengan warna neon.

Tokoh utamanya **kotak kado**: kertas merah muda bergaris zigzag, pita ungu, di atas latar kuning. Kotak yang sama muncul di beranda, halaman patungan, dan halaman buka kado. Satu layar punya satu pekerjaan utama. Cuma ada tema terang.

## Colors

- **Ground** `#FFC93C`: latar halaman.
- **Card** `#FFFDF6`: panel tempat orang membaca dan mengisi.
- **Ink** `#24123F`: teks, garis fokus, dan bagian bawah halaman.
- **Soft** `#5D4A7C`: teks bantu.
- **Primary** `#4B2BD6`: tombol utama dan pita. Artinya selalu "bisa diklik" atau "bagian dari kado".
- **Paper** `#FF7D9C`: cuma buat kertas kado, bukan buat teks atau tombol.
- **Bad** `#B3123A`: kesalahan dan peringatan uang.
- **Line** `#E6DCC4`: pemisah baris.
- **Control** `#8A7A9E`: garis tepi kolom isian dan pilihan. Kontrasnya 3,9:1 dari minimal 3:1.

| Pasangan | Kontras |
| --- | --- |
| Ink di atas Ground | 11,1:1 |
| Ink di atas Card | 16,7:1 |
| Soft di atas Card | 7,5:1 |
| Soft di atas Ground | 5,0:1 |
| Putih di atas Primary | 8,0:1 |
| Bad di atas Card | 6,7:1 |

Teks kesalahan sebaiknya selalu di dalam panel, karena kontras Bad di atas Ground cuma pas-pasan. Status selalu punya kata, bukan warna saja.

## Typography

**Gabarito** buat judul, logo, dan jumlah lembar. **Figtree** buat semua yang lain. Next.js menyajikan keduanya dari server sendiri, jadi Google nggak menerima data pengunjung.

- `display` mengecil dari 56 px sampai 34 px mengikuti lebar layar.
- Teks antarmuka memakai huruf kapital di awal kalimat saja.
- Lebar paragraf maksimal 62 karakter.
- Teks terkecil 14 px, cuma di bagian bawah halaman.

## Layout

Lebar isi maksimal 1080 px, dengan jarak tepi 5% dan minimal 16 px. Halaman perkenalan memakai dua kolom: teks dan kotak kado, lalu jadi satu kolom di bawah 760 px. Semua langkah memakai **Layar**: satu panel selebar maksimal 460 px, satu pertanyaan, dan tombol utama yang menempel di bawah.

| Halaman | Yang pertama terlihat |
| --- | --- |
| Beranda, pengunjung baru | "Gift stocks together, quietly", tombol "Wrap a gift", kotak kado |
| Beranda, punya akun | Kado yang menunggu, saldo tertutup, tombol "Wrap a gift" |
| Bikin kado | Satu pertanyaan, lima layar |
| Patungan | "Chip in for Maya", nominal besar, hasil cek tujuan |
| Buka kado | Kartu ucapan, lalu tombol "Unwrap" |
| Halaman kado | Jumlah pemberi, lalu satu tindakan yang paling berguna |
| Proof | Tabel tiga kolom |

## Elevation & Depth

Panel rata tanpa bayangan. Kedalaman cuma ada di kotak kado: sisi yang lebih gelap dan bayangan di lantai.

## Shapes

Sudut 24 px buat layar langkah, 18 px buat panel dan kartu ucapan, 12 px buat tombol dan kolom. Tombol kedua berupa garis tepi 2 px warna Ink. Kotak kado bersudut 6 px supaya terlihat seperti kardus.

## Motion & Micro-interaction

Satu momen besar: **tutup kotak terangkat** (0,9 detik, sedikit memantul), lalu jumlah lembar naik dari dalam (0,8 detik). Mulai cuma setelah isi kado berhasil dibaca.

- Proses yang lama menampilkan nama tahap yang sedang berjalan. Jangan pakai persentase palsu.
- Kalau `prefers-reduced-motion` aktif, transisi dimatikan.
- Nggak ada animasi latar dan nggak ada suara.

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

**Tombol.** Tinggi minimal 48 px. Fokus keyboard memakai garis Ink 3 px. Tombol mati saat proses berjalan, dan nama tahapnya tampil di atasnya. Satu layar punya satu tombol Primary. Tindakan kedua memakai garis tepi atau teks bergaris bawah.

**Pilihan.** Kartu kecil dengan judul tebal dan satu baris penjelasan. Yang dipilih bergaris Primary dan berlatar `#F1EDFF`.

**Panel.** Satu panel buat satu urusan. Jangan taruh panel di dalam panel.

**Kotak kado.** Dua keadaan: tertutup dan terbuka. Isi kado cuma tampil saat terbuka.

**Kartu ucapan.** Empat gambar: Birthday, New Year, Wedding, Thank you. Gambar memakai warna yang sudah ada, ditambah hijau buat tangkai bunga.

**Nominal.** Angka 64 px di tengah, mengecil ke 46 px kalau panjang. Pilihan cepat ada di bawahnya.

**Saldo.** Tertutup sebagai `$•••` sampai diklik.

**Tahap dan kesalahan.** Muncul di dekat tombol yang diklik dan dibacakan pembaca layar.

**Salin link.** Tombol berubah jadi "Copied". Kalau browser menolak, link muncul di kolom buat disalin manual. Link kado selalu ditemani peringatan bahwa link itu kunci.

**Cek tujuan.** Kalimat pendek di layar patungan. Kalau nggak cocok, warnanya Bad dan tombol patungan mati. Tombolnya juga mati selama pengecekan.

**Tabel bukti.** Kode acak memakai huruf 13 px dan boleh terpotong ke baris baru. **Usulan:** di ponsel, ringkas jadi beberapa karakter awal dan akhir.

## Do's and Don'ts

- Pakai satu gambar utama per layar: kotak kado, kartu, atau tanda centang.
- Jangan taruh dua pertanyaan di satu layar.
- Tunjukkan yang tetap publik di tempat orang mengambil keputusan.
- Jangan pakai grafik harga, warna hijau-merah naik turun, atau bahasa untung rugi.
- Jangan pakai logo perusahaan asli.
- Jangan pakai emoji sebagai ikon.
- Jangan buka tutup kotak sebelum kadonya benar-benar berpindah.
