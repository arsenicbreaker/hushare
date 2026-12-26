---
version: alpha
name: Hushare
description: Putih, lega, dan tegas, dengan warna pastel dan kotak kado sebagai satu-satunya hiasan. Ramah dan jujur soal privasi.
colors:
  primary: "#17141F"
  primary-hover: "#35303F"
  accent: "#4B2BD6"
  accent-dark: "#361BAB"
  ground: "#FFFFFF"
  fill: "#F4F3F6"
  fill-strong: "#E9E7EE"
  ink: "#17141F"
  soft: "#676271"
  line: "#E7E5EC"
  control: "#8A8494"
  lilac: "#DED6FF"
  sun: "#FFD24D"
  pink: "#FFD0DC"
  mint: "#CFECD6"
  paper: "#FF7D9C"
  paper-line: "#FFA3B8"
  good: "#14804A"
  bad: "#B3123A"
typography:
  hero:
    fontFamily: Host Grotesk
    fontSize: 104px
    fontWeight: 500
    lineHeight: 0.94
    letterSpacing: -0.055em
  display:
    fontFamily: Host Grotesk
    fontSize: 52px
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: -0.035em
  screen-title:
    fontFamily: Host Grotesk
    fontSize: 35px
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: -0.035em
  amount:
    fontFamily: Host Grotesk
    fontSize: 68px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.055em
  heading:
    fontFamily: Host Grotesk
    fontSize: 25px
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: -0.035em
  body:
    fontFamily: Host Grotesk
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Host Grotesk
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1.2
  small:
    fontFamily: Host Grotesk
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  input: 18px
  choice: 20px
  tile: 26px
  panel: 28px
  screen: 36px
  pill: 999px
spacing:
  sm: 8px
  md: 12px
  lg: 18px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 15px
    height: 52px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-quiet:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: 15px
    height: 52px
  panel:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: 28px
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.input}"
    padding: 14px
    height: 54px
  choice-selected:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.ink}"
    rounded: "{rounded.choice}"
  waiting:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
---

# Desain Hushare

Sumbernya `apps/web/src/app/globals.css` per 26 Desember 2026. Yang belum ada di kode diberi tanda **Usulan**.

## Overview

Hushare terasa seperti menerima kado dari teman. Bukan aplikasi trading, dan bukan aplikasi kripto gelap dengan warna neon.

Acuannya dua web pilihan pemilik proyek: **Holdsake** (aplikasi putih, saldo besar di tengah, ubin tindakan, tombol angka, tombol hitam penuh di bawah) dan **Morrow** (judul raksasa yang rapat dengan baris kedua berwarna, menu melayang, kartu pastel miring di sekitar ponsel). Yang diambil susunannya. Warna ungu dan kotak kado tetap milik Hushare.

Tokoh utamanya **kotak kado**: kertas merah muda bergaris zigzag dengan pita ungu. Kotak yang sama muncul di halaman perkenalan, kado yang menunggu, dan halaman buka kado. Satu layar punya satu pekerjaan utama. Cuma ada tema terang.

## Colors

- **Ground** `#FFFFFF`: latar halaman dan layar.
- **Fill** `#F4F3F6`: panel, pilihan, dan tombol kedua. Tanpa garis tepi.
- **Ink** `#17141F`: teks, tombol utama, dan bagian gelap di halaman perkenalan.
- **Soft** `#676271`: teks bantu di atas Ground atau Fill. Di atas warna pastel, pakai Ink.
- **Accent** `#4B2BD6`: baris kedua judul, pita, pilihan yang aktif, dan garis fokus.
- **Lilac, Sun, Pink, Mint**: bidang pastel. Sun dipakai saat ada kado yang menunggu atau perlu dikasih.
- **Paper** `#FF7D9C`: cuma buat kertas kado, bukan buat teks atau tombol.
- **Good** `#14804A`: tanda centang berhasil.
- **Bad** `#B3123A`: kesalahan dan peringatan uang.
- **Control** `#8A8494`: garis tepi kolom isian dan lingkaran pilihan.

| Pasangan | Kontras |
| --- | --- |
| Ink di atas Ground | 18,2:1 |
| Ink di atas Sun | 12,6:1 |
| Ink di atas Pink | 13,2:1 |
| Soft di atas Ground | 5,9:1 |
| Soft di atas Fill | 5,3:1 |
| Accent di atas Ground | 8,0:1 |
| Bad di atas Ground | 6,9:1 |
| Control di atas Ground | 3,6:1 (minimal 3:1) |
| Control di atas Fill | 3,3:1 (minimal 3:1) |

Status selalu punya kata, bukan warna saja.

## Typography

**Host Grotesk** buat semuanya. Judul dan nominal memakai tebal 500 dengan jarak huruf rapat. Next.js menyajikannya dari server sendiri, jadi Google nggak menerima data pengunjung.

- Judul perkenalan mengecil dari 104 px sampai 47 px mengikuti lebar layar.
- Teks antarmuka memakai huruf kapital di awal kalimat saja.
- Lebar paragraf maksimal 62 karakter.
- Teks terkecil 14 px di bagian bawah halaman, dan 13 px buat kode acak.

## Layout

Lebar isi maksimal 1120 px, dengan jarak tepi 5% dan minimal 16 px. Menu berupa pil yang melayang di atas halaman.

Halaman perkenalan berurutan: judul di tengah, contoh ponsel dengan tiga kartu miring, tiga langkah, bagian gelap soal yang dilihat publik, lalu ajakan penutup. Tiga langkah jadi satu kolom di bawah 860 px.

Semua langkah memakai **Layar**: selebar maksimal 440 px, satu pertanyaan, dan tombol utama yang menempel di bawah. Di ponsel (sampai 520 px) layar mengisi halaman tanpa bingkai.

| Halaman | Yang pertama terlihat |
| --- | --- |
| Beranda, pengunjung baru | "Gift stocks together, quietly", tombol "Wrap a gift", contoh layar patungan |
| Beranda, punya akun | Kado yang menunggu, saldo tertutup, ubin "Wrap a gift" |
| Bikin kado | Satu pertanyaan, lima layar |
| Patungan | "Chip in for Maya", nominal besar, hasil cek tujuan |
| Buka kado | Kartu ucapan, lalu tombol "Unwrap" |
| Halaman kado | Jumlah pemberi, lalu satu tindakan yang paling berguna |
| Proof | Tabel tiga kolom |

## Elevation & Depth

Bayangan lembut cuma ada di yang memang mengambang: menu, tombol utama, layar langkah di komputer, serta ponsel dan kartu di halaman perkenalan. Panel dan pilihan rata tanpa bayangan. Kotak kado punya sisi yang lebih gelap dan bayangan di lantai.

## Shapes

Semuanya bulat dan lembut: pil buat tombol dan menu, 36 px buat layar, 28 px buat panel, 26 px buat ubin, 20 px buat pilihan, 18 px buat kolom isian. Kotak kado bersudut 6 px supaya terlihat seperti kardus.

## Motion & Micro-interaction

Satu momen besar: **tutup kotak terangkat** (0,9 detik, sedikit memantul), lalu jumlah lembar naik dari dalam (0,8 detik). Mulai cuma setelah isi kado berhasil dibaca.

- Proses yang lama menampilkan nama tahap yang sedang berjalan. Jangan pakai persentase palsu.
- Kalau `prefers-reduced-motion` aktif, transisi dimatikan.
- Di halaman perkenalan, tiga kartu bergeser keluar dari balik ponsel satu kali (0,9 detik).
- Tombol mengecil sedikit saat ditekan.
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

**Tombol.** Tinggi 52 px, dan pil kecil minimal 44 px. Fokus keyboard memakai garis Accent 3 px. Tombol mati saat proses berjalan, dan nama tahapnya tampil di atasnya. Satu layar punya satu tombol hitam. Tindakan kedua memakai latar Fill atau teks bergaris bawah.

**Pilihan.** Baris berlatar Fill dengan judul, satu baris penjelasan, dan lingkaran pilihan. Yang dipilih berlatar Lilac.

**Tanda saham.** Huruf pertama nama perusahaan di lingkaran pastel, sebagai pengganti logo.

**Ubin tindakan.** Dua ubin di bawah saldo. Yang utama hitam. Ubin handle hilang setelah orang punya handle.

**Panel.** Satu panel buat satu urusan. Jangan taruh panel di dalam panel.

**Kotak kado.** Dua keadaan: tertutup dan terbuka. Isi kado cuma tampil saat terbuka.

**Kartu ucapan.** Empat gambar: Birthday, New Year, Wedding, Thank you. Gambar memakai warna yang sudah ada, ditambah hijau buat tangkai bunga.

**Nominal.** Angka 68 px di tengah, mengecil ke 48 px kalau panjang. Di bawahnya ada pilihan cepat dan tombol angka sendiri, jadi keyboard ponsel nggak menutupi layar. Mengetik dengan keyboard komputer tetap bisa.

**Saldo.** Tertutup sebagai `$•••` sampai diklik.

**Tahap dan kesalahan.** Muncul di dekat tombol yang diklik dan dibacakan pembaca layar.

**Salin link.** Tombol berubah jadi "Copied". Kalau browser menolak, link muncul di kolom buat disalin manual. Link kado selalu ditemani peringatan bahwa link itu kunci.

**Cek tujuan.** Kalimat pendek di layar patungan. Kalau nggak cocok, warnanya Bad dan tombol patungan mati. Tombolnya juga mati selama pengecekan.

**Tabel bukti.** Kode acak memakai huruf 13 px dan boleh terpotong ke baris baru. **Usulan:** di ponsel, ringkas jadi beberapa karakter awal dan akhir.

## Logo

Kotak kado yang sekaligus gembok: pita jadi gagangnya, dan ada lubang kunci di tengah. Artinya kado yang isinya terkunci sampai dibuka.

| File | Dipakai buat |
| --- | --- |
| `apps/web/public/logo.svg` | Logo dengan nama, di latar terang |
| `apps/web/public/logo-white.svg` | Logo dengan nama, di latar gelap atau ungu |
| `apps/web/public/logo-mark.svg` | Gambar saja |
| `apps/web/src/app/icon.svg` | Ikon tab, jadi lebih terang di browser gelap |
| `apps/web/src/app/apple-icon.png` | Ikon layar utama iPhone |

Satu warna saja: Accent atau putih. Jangan dimiringkan, diberi garis tepi, atau dipisah dari lubang kuncinya. Ukuran terkecil 16 px.

## Do's and Don'ts

- Pakai satu gambar utama per layar: kotak kado, kartu, atau tanda centang.
- Jangan taruh dua pertanyaan di satu layar.
- Tunjukkan yang tetap publik di tempat orang mengambil keputusan.
- Jangan pakai grafik harga, warna hijau-merah naik turun, atau bahasa untung rugi.
- Jangan pakai logo perusahaan asli.
- Jangan pakai emoji sebagai ikon.
- Jangan buka tutup kotak sebelum kadonya benar-benar berpindah.
