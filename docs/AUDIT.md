# Audit blueprint Hushare

26 Desember 2026. Yang diaudit: blueprint versi pertama, termasuk desain kontraknya.

**Hasil:** alur produknya masuk akal, tapi ada empat celah yang bisa bikin uang hilang atau kado kosong. Keempatnya sudah diperbaiki di prototipe v3 dan diuji. Sisanya soal privasi, pengalaman pakai, dan dokumen yang belum ada.

## Celah serius

| No | Temuan | Akibat | Perbaikan | Status di MVP |
| --- | --- | --- | --- | --- |
| A1 | Pembuat kado yang bikin kunci pembuka, jadi dia juga memegangnya | Ani bisa membuka sendiri kado hasil patungan | Kado ke @handle pakai kunci sekali pakai yang cuma bisa dihitung penerima. Lihat [MECHANISM.md](MECHANISM.md#kunci-kado) | Diuji |
| A2 | cUSDCMock bisa dicetak siapa saja, dan nominal kado nggak dibatasi | Orang iseng bisa menguras stok saham. Kado orang lain terbuka tapi isinya nol | Batas $10.000 per kado, dicek dalam keadaan terenkripsi. Kelebihan otomatis balik | Diuji |
| A3 | Penjumlahan total bisa berputar balik ke nol kalau ada nominal raksasa | Catatan nominal lebih besar dari uang yang masuk | Yang dicek `nominal <= batas - total`, bukan `total + nominal <= batas` | Diuji |
| A4 | Daftar handle cuma di server | Server yang dibobol bisa mengganti kunci Maya, lalu mengambil kado berikutnya | Kunci tiap handle dicatat di kontrak `HandleRegistry` dan nggak bisa ditimpa | Diuji |

A1 masih berlaku buat kado lewat link. Penerimanya belum punya kunci, jadi pembuat kado tetap bisa membukanya. Halaman patungan sudah memperingatkan pemberi soal ini.

## Celah privasi

| No | Temuan | Perbaikan | Status |
| --- | --- | --- | --- |
| B1 | Kalau satu kunci dipakai untuk kado dan kartu, semua pemberi bisa baca kartu | Dua rahasia turunan yang terpisah: satu buat verifikasi, satu buat kartu | Diuji |
| B2 | Judul kado dan nama pembuat terbaca di server | MVP nggak punya judul. Nama penerima ada di link patungan, setelah `#`, dan nggak dikirim ke server | Beres |
| B3 | Kalau alamat dompet dicatat bersama handle, semua orang tahu dompet @maya | Registry cuma menyimpan hash handle dan kunci publik, tanpa alamat dompet | Diuji |
| B4 | Hash handle bisa ditebak dari daftar nama | Diakui. Yang terbongkar cuma "handle ini terdaftar" | Diterima |
| B5 | Server bisa menghubungkan pengirim, penerima, dan waktu | Diakui di [SECURITY-PRIVACY.md](SECURITY-PRIVACY.md) | Diterima |

## Celah produk

| No | Temuan | Perbaikan | Status |
| --- | --- | --- | --- |
| C1 | Refund harus ditarik satu per satu dan butuh gas | Uang selalu ke pemberinya dan gas dibayar server. Pemberi masih harus klik "Take my money back" | Sebagian |
| C2 | Saldo demo butuh dua transaksi dari pengguna baru | Server langsung mencetak dan membungkus $500 ke dompet pengguna | Diuji di tes lokal |
| C3 | Kado kosong bisa dibuka dan batas waktu bebas | Minimal satu pemberi. Batas waktu 10 menit sampai 30 hari | Diuji |
| C4 | Buka kado di detik terakhir bisa gagal di blockchain | Tombol buka ditutup 5 menit sebelum batas | Belum |
| C5 | Belum ada rancangan layar kosong, nunggu, gagal, dan layar kecil | Ditulis di [USER-FLOWS.md](USER-FLOWS.md) dan [DESIGN.md](DESIGN.md) | Ada di MVP |

## Temuan di kode MVP

Kode dibaca 26 Desember 2026, setelah blueprint diaudit. Perbaikannya dicek lagi di kode pada hari yang sama, tapi tesnya dijalankan oleh pembuat MVP.

| No | Temuan | Perbaikan | Status |
| --- | --- | --- | --- |
| D1 | `/api/claim` dan `/api/refund` nggak punya batas harian. Orang bisa membuat banyak kado sendiri dan menghabiskan gas server | Masing-masing 300 per hari total dan 20 per alamat IP | Selesai |
| D2 | Kunci dompet dan kunci handle tersimpan tanpa enkripsi di `localStorage` | Cukup buat demo. Tambahkan login email sebelum dipakai lebih luas | Terbuka |
| D3 | Batas waktu tercepat di layar 1 hari, jadi juri nggak bisa mencoba refund karena lewat waktu | Pilihan "15 minutes, to try out refunds". Bukan 10, karena batas minimal kontrak dihitung dari blok saat kado tercatat | Selesai |
| D4 | Garis tepi kolom isian terlalu pucat: kontras 1,4:1, minimal 3:1 | Warna khusus `#8A7A9E`, kontras 3,9:1 | Selesai |
| D5 | Kartu terenkripsi nggak diikat ke nomor kado | Chain, alamat kontrak, dan nomor kado jadi data tambahan AES-GCM | Selesai |
| D6 | Tombol patungan tetap aktif walau tujuan kado nggak cocok | Tombol mati selama pengecekan dan kalau nggak cocok | Selesai |

## Yang masih terbuka

- **Belum ada transaksi asli di BSC testnet.** Alur web lolos di jaringan lokal dengan enkripsi tiruan. Buka kado 4 saham lolos simulasi terhadap kontrak Zama asli.
- **Belum ada login email.** Akun hilang kalau data browser dihapus.
- **Data kado kalau server hilang.** Penerima handle butuh `ephemeral` dari server. Kalau server mati sampai batas waktu lewat, uang balik ke pemberi. Obatnya: catat `ephemeral` di event blockchain.
- **Dolar dari kado yang dibuka tertahan di kontrak.** Versi asli butuh pembelian saham dan penyelesaian dana.
- **Kode yang disajikan server harus dipercaya.** Registry nggak menutup risiko website yang diubah.
- **Belum ada audit pihak luar.**
