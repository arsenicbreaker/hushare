# User flow Hushare

Alur ini mengikuti kode MVP per 26 Desember 2026. Teks layar berbahasa Inggris karena itu bahasa antarmukanya. Bagian bertanda **Rencana** belum ada di kode.

## Peta alur

```mermaid
flowchart TD
  A[Home] --> B[1 Who is it for?]
  B --> C[2 What goes inside?]
  C --> D[3 Add a card]
  D --> E[4 Your part, or skip]
  E --> F[5 Ready to wrap?]
  F --> G[Copy link for friends]
  G --> H[Friends chip in]
  H --> I{Opened before the deadline?}
  I -->|yes| J[Recipient sees the stock]
  I -->|no| K[Givers take their money back]
  H --> L[Creator cancels]
  L --> K
```

## Prinsip layar

Alurnya meniru kesederhanaan video promo Holdsake: satu pertanyaan per layar, satu tombol utama di bawah, dan kado yang menunggu langsung tampil di beranda. Warna, gambar, dan teksnya tetap milik Hushare.

| Holdsake | Hushare |
| --- | --- |
| Saldo langsung tampil | Saldo tertutup `$•••` sampai pemiliknya klik "Show my balance" |
| Pengirim mengisi seluruh kado | Pembuat mengisi bagiannya, lalu teman ikut patungan |
| Isi dan nilai kado tampil sebelum dibuka | Penerima cuma melihat kartu dan jumlah pemberi sampai kado dibuka |
| Dana bersama menampilkan total dan sahamnya | Total dan jenis saham nggak tampil di halaman patungan |

**Belum diambil dari Holdsake:** satu kado berisi beberapa saham (F17 di [PRD.md](PRD.md)) dan dana yang terkunci sampai tanggal tertentu. Keduanya butuh perubahan kontrak.

## 1. Akun baru

Akun dibuat otomatis di browser saat pertama dibuka. Nggak ada formulir. Ada dua kunci: satu buat dompet, satu buat handle, supaya handle nggak membocorkan alamat dompet.

| Kejadian | Sistem | Kalau gagal |
| --- | --- | --- |
| Pertama kali bikin kado atau patungan | Server kirim sedikit tBNB dan $500 terenkripsi | "Daily limit reached here. Try again tomorrow." |
| Pilih handle di `/handle`, dari tombol "Get gifts by name" di beranda | Kunci handle menandatangani, server mendaftarkannya di blockchain | "That handle is taken." |

Aturan handle: 3 sampai 20 huruf, angka, atau garis bawah. Diubah ke huruf kecil. Namanya nggak bisa diganti, tapi kuncinya bisa. Pendaftaran makan sekitar 10 detik.

Akun hilang kalau data browser dihapus, kecuali pengguna masuk dengan Google atau email, atau menyimpan kode pemulihan. Lihat "Simpan akun".

## 2. Beranda

Pengunjung baru melihat halaman perkenalan. Setelah punya handle atau kado, beranda berubah jadi halaman akun:

1. **Kado yang menunggu**, dengan tombol "Open". Kalau nggak ada, bagian ini nggak tampil.
2. **Saldo**, tertutup sampai diklik. Setelah dibuka: total, dolar, dan nilai tiap saham.
3. **Tombol utama "Wrap a gift".**
4. **Daftar kado.** Satu baris membuka satu halaman kado (`/gift/<nomor>`).

## 3. Bikin kado

| Layar | Isi | Tombol |
| --- | --- | --- |
| 1. Who is it for? | Satu kolom. Nama biasa menghasilkan link kado, `@handle` mengunci kado ke pemiliknya | Next |
| 2. What goes inside? | Empat saham tiruan | Next |
| 3. Add a card | Empat gambar kartu dan catatan maksimal 500 karakter | Next |
| 4. How much will you put in? | Nominal besar dan pilihan $10, $25, $50, $100 | Next atau Skip for now |
| 5. Ready to wrap? | Kartu, saham, nominal, dan batas waktu: 15 minutes, 1 day, 3 days, 1 week, 4 weeks | Wrap it |

- Tombol kembali di HP mundur satu layar. Kalau halaman dimuat ulang, isian mulai dari awal.
- Gambar kartu dienkripsi bersama catatannya.
- Layar nominal menampilkan saldo. Nominal yang lebih besar dari saldo langsung ditandai merah dan tombolnya mati.
- Saldo dicek lagi sebelum kado dibuat. Kalau kado sudah jadi tapi patungan pertama gagal, layar mengatakan keduanya dengan jelas.
- Halaman hasil cuma memberi "Copy link for friends". Link pembuka kado ada di halaman kado, supaya nggak tertukar.

Kalau handle nggak ada: "Nobody uses @maya yet. Type their name without the @ to send a link instead." Kartu ikut tersimpan di transaksi yang sama dengan kadonya.

### Halaman kado

Pembuat melihat jumlah pemberi dan batas waktu. Untuk kado lewat link, "Copy the gift link" baru muncul setelah ada pemberi, dengan peringatan bahwa pemegangnya bisa membuka kado.

## 4. Patungan

```mermaid
sequenceDiagram
  actor Budi
  participant Web as Browser Budi
  participant Z as Layanan Zama
  participant T as cUSDCMock
  participant H as HushareGift
  Budi->>Web: buka link patungan
  Web->>Web: cocokkan tujuan kado dengan kunci @maya
  Budi->>Web: ketik $30
  Web->>Z: enkripsi dan minta bukti
  Z-->>Web: data terenkripsi dan bukti
  Web->>T: confidentialTransferAndCall
  T->>H: uang terenkripsi masuk
  H->>H: cek batas, tambah catatan dan total
  H-->>T: diterima atau ditolak, terenkripsi
  T-->>Budi: kelebihan balik otomatis
  Web->>Z: baca catatan milik Budi
  Z-->>Web: $30
  Web-->>Budi: $30 is in
```

| Keadaan | Yang tampil |
| --- | --- |
| Tujuan cocok | "Checked: only @maya can open this gift." |
| Kado lewat link | Ada layar peringatan dulu dengan tombol "I trust them, chip in", kecuali untuk pembuatnya sendiri |
| Tujuan nggak cocok | "This gift is not locked to @maya. Ask whoever sent you the link for the right one." Tombol patungan mati |
| Saldo kurang | Langsung saat mengetik: "Too much, you have $20" Tombolnya mati |
| Tercatat nol setelah dikirim | "Nothing was added, and your money is still yours. One person can put at most $10,000 in a gift." |
| Kurang dari 3 pemberi | "With fewer than three givers, someone who learns the total could work out the other amounts." |
| Sudah dibuka, batal, atau lewat waktu | Kolom nominal hilang, alasannya tampil |

## 5. Buka kado

```mermaid
sequenceDiagram
  actor Maya
  participant Web as Browser Maya
  participant S as Server Hushare
  participant H as HushareGift
  participant Z as Layanan Zama
  Maya->>Web: klik Open di beranda, atau buka link
  Web->>H: ambil data kado tersegel
  Web->>Web: hitung kunci kado, buka kartu
  Maya->>Web: klik Unwrap
  Web->>Web: tanda tangan izin ke dompet Maya
  Web->>S: nomor kado, alamat, tanda tangan
  S->>H: claim, gas dibayar server
  H->>H: hitung 4 saham, 3 di antaranya nol
  H-->>Web: kado terbuka
  Web->>Web: ambil 4 transfer dari transaksi buka kado
  Web->>Z: baca isi 4 transfer milik Maya
  Z-->>Web: jenis dan jumlah saham
  Web-->>Maya: You own 0.25 mock shares of Nvidia
```

| Keadaan | Yang tampil |
| --- | --- |
| Kunci nggak cocok atau link terpotong | "This gift needs its own key" |
| Belum ada pemberi | "Nobody has chipped in yet. Come back a little later." |
| Koneksi putus setelah klik "Unwrap" | Tombol "Look inside again". Server menyimpan transaksi pertama, jadi kado nggak hilang |
| Sudah dibuka di browser lain | "This gift has already been opened. If that was you, use the same browser as before." |
| Lewat waktu | "It was cancelled or not opened in time, so everyone can take their money back." |

Animasi tutup kotak jalan setelah isi kado terbaca. Tombol "Unwrap" ditutup 1 menit sebelum batas supaya transaksi nggak telat.

## 6. Refund dan batal

- **Lewat waktu:** beranda menandai kado "Money to take back". Pemberi membuka halaman kado dan klik "Take my money back". Server membayar gas. Setelah selesai tampil "$12.34 is back in your balance." Pemberi lain di kado itu otomatis ikut di-refund.
- **Batal:** pembuat klik "Cancel gift" di halaman kado, lalu "Yes, cancel it". Link kado langsung nggak berlaku dan uang semua pemberi langsung dikirim balik.
- **Website mati:** siapa pun bisa memanggil `refund(id, giver)` langsung di kontrak.
- **Tanpa klik:** server mengecek kado yang lewat waktu tiap menit dan mengirim uangnya balik. Di Vercel, jadwalnya sekali sehari.

## Simpan akun

Link "Save your account" di beranda membuka `/account`. Di situ ada "Copy my recovery code" "Use a recovery code", "Set a password", dan "Get a new key" buat yang punya handle.

Setelah password dipasang, akun dan kodenya dienkripsi, dan tiap buka halaman tampil "Welcome back" dengan kolom password. Password nggak bisa di-reset. Tanpa password, pemegang kode menguasai akunnya, dan layar mengatakannya.

**Login Google dan email:** tombol "Continue with Google or email" ada di halaman depan, di `/account`, dan di layar "Welcome back". Pengguna memilih "Continue with Google", atau mengisi email lalu 6 angka yang dikirim ke sana. Google dan kode email bisa membuka akun yang berbeda walau alamatnya sama, dan layar mengatakannya. Kalau browser itu sudah punya akun yang terisi, layar memperingatkan bahwa akun itu diganti. Di perangkat baru, saldo langsung kembali dan handle kembali setelah diketik lagi di `/handle`. Link kado yang pernah dibuat cuma ada di kode pemulihan. Setelah kunci handle diganti, login saja nggak cukup buat mengembalikan handle.

## 7. Halaman bukti

`/proof/<nomor kado>` menampilkan tiga kolom: nama data, isi di blockchain, dan yang bisa dibaca akun ini.

1. Orang asing melihat kode acak dan "Hidden from you".
2. Pemberi atau pembuat klik "Decrypt what I can read" dan melihat datanya sendiri.
3. Bagian bawah menyebut yang nggak disembunyikan Hushare, dengan tautan BscScan.

**Rencana:** tombol "Try to read it as a stranger" yang memperlihatkan penolakan langsung dari jaringan Zama, dan kado contoh siap pakai buat juri.

## 8. Lihat saldo

"Show my balance" di beranda membuka saldo dolar dan saham milik akun itu, dan "Hide" menutupnya lagi. **Rencana:** mengeluarkan saham dari token terenkripsi, dengan peringatan bahwa jenis dan jumlahnya jadi publik.
