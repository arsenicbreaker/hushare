# Audit UI/UX

26 Desember 2026. Yang dicek: semua layar dan alur, dari bikin kado sampai refund.

## Cara cek

- 27 keadaan layar difoto di lebar 320, 390, 768, dan 1280 px, termasuk layar error dan input salah.
- Di tiap layar dicari: isi yang keluar layar, teks terpotong, tombol di bawah 44 px, dan pelanggaran aksesibilitas (axe).
- Kontras warna dihitung terhadap bagian paling gelap dari latar.
- Setelah perbaikan, 9 alur browser dijalankan ulang dan semuanya lolos.

## Temuan

### Tinggi

| ID | Temuan | Perbaikan | Status |
|---|---|---|---|
| U1 | Nominal di atas saldo baru ditolak di akhir, jadi user harus balik lagi | Saldo tampil di langkah nominal. Kalau kurang, muncul "Too much, you have $500" dan Next mati | Selesai |
| U2 | Peringatan kado lewat link tersembunyi di bawah keypad | Jadi layar sendiri sebelum isi nominal, tombolnya "I trust them, chip in" | Selesai |
| U3 | Tombol tetap aktif saat nama, catatan, nominal, handle, atau password belum benar | Tombol mati sampai isinya benar, dan aturannya ditulis di layar | Selesai |
| U4 | Tutup kotak menimpa judul "This gift has been opened" | Ukuran dan jarak kotak diubah | Selesai |
| U5 | Halaman 404 putih polos | Halaman "Nothing here" dengan gaya Hushare | Selesai |
| U6 | Beberapa layar buntu tanpa tombol: kado tidak ada, gagal memuat | Ada tombol coba lagi dan "Go to my gifts" | Selesai |

### Sedang

| ID | Temuan | Perbaikan | Status |
|---|---|---|---|
| U7 | Teks bukti menyebut "middle column", padahal di HP tidak ada kolom | Teks ditulis ulang | Selesai |
| U8 | Handle panjang menggencet logo di layar 320 px | Handle dipendekkan dengan titik-titik, logo tetap utuh | Selesai |
| U9 | Kado yang sudah dibuka hanya tertulis "Opened" | Tertulis "From 2 people" | Selesai |
| U10 | Langkah pertama bikin kado tidak punya tombol kembali | Ditambahkan, kembali ke beranda | Selesai |
| U11 | Baris terakhir keypad tertutup di layar laptop pendek | Keypad disembunyikan di layar pendek yang memakai mouse, nominal diketik | Selesai |
| U12 | Teks hukum panjang muncul di setiap langkah | Di dalam alur cukup satu baris | Selesai |
| U13 | Handle yang baru dibuat tidak bisa langsung disalin | Tombol "Copy my handle" | Selesai |
| U14 | Beberapa tautan lebih kecil dari 44 px | Diperbesar, "Save your account" jadi tombol | Selesai |

### Rendah

| ID | Temuan | Perbaikan | Status |
|---|---|---|---|
| U15 | Ikon di daftar saldo beda ukuran | Disamakan | Selesai |
| U16 | Ubin "Wrap a gift" terlalu besar saat sendirian | Dibuat ringkas | Selesai |
| U17 | Koin saham tidak muncul saat konfirmasi | Ditambahkan | Selesai |
| U18 | Batas panjang catatan tidak kelihatan | Sisa karakter muncul saat tinggal sedikit | Selesai |
| U19 | Tombol "+" di luar area navigasi untuk pembaca layar | Digabung ke satu navigasi | Selesai |
| U20 | Garis tepi kolom isian hanya 2,6:1 di bagian latar paling gelap, patokannya 3:1 | Belum diubah. Bidang kolomnya sendiri lebih terang dari latar | Terbuka |
| U21 | Judul tab browser sama di semua halaman | Tiap halaman aplikasi punya judul sendiri | Selesai |
| U22 | Isian hilang kalau halaman dimuat ulang di tengah bikin kado | | Terbuka |
| U23 | Akun berpassword minta password lagi tiap halaman dimuat ulang | Disengaja: kunci tidak disimpan dalam keadaan terbuka | Tetap |

## Kontras

| Warna | Rasio di latar paling gelap | Patokan |
|---|---|---|
| Teks sekunder | 5,1:1 | 4,5:1 |
| Teks error | 5,2:1 | 4,5:1 |
| Kata abu-abu di judul besar | 3,2:1 | 3:1 untuk teks besar |

## Belum dicek

- iPhone dan Android sungguhan. Semua ukuran HP di atas adalah emulasi di Chrome.
- Safari dan Firefox.
- Pembaca layar sungguhan. Yang dicek baru aturan otomatis dari axe.
