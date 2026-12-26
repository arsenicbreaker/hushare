# Audit Hushare

Audit kode menyeluruh, 26 Desember 2026: kontrak, enkripsi, server, dompet gas, kunci di browser, dan rencana deploy. Ini audit internal, bukan pengganti audit pihak luar.

**Hasil:** satu celah kritis di privasi, dan sudah ditutup. Nggak ada jalan yang ditemukan buat mengambil uang orang lain dari kontrak. Empat temuan masih terbuka dan butuh keputusan atau dana testnet.

## Temuan, dari yang paling berat

| No | Tingkat | Temuan | Perbaikan | Status |
| --- | --- | --- | --- | --- |
| W1 | Kritis | Batas $10.000 dihitung dari total kado. Orang luar bisa mengirim nominal sedikit di bawah batas, melihat mana yang ditolak, lalu menebak total. Dengan mengulangnya setelah tiap patungan, nominal tiap teman juga ketahuan | Batas dihitung dari catatan pemberi sendiri | Selesai, ada tesnya. Tes itu gagal di kontrak lama |
| W2 | Tinggi | Kartu dan data pembuka kado ke handle cuma ada di server. Kalau database hilang, kado nggak bisa dibuka. Server juga tahu kado mana buat siapa | Semua disimpan di kontrak. Browser penerima mencari kadonya sendiri. API kartu dan kotak masuk dihapus | Selesai |
| W3 | Tinggi | Kunci cuma ada di satu browser. Data browser terhapus berarti saldo dan handle hilang | Kode pemulihan di `/account` | Selesai. Kunci tetap belum dienkripsi |
| W4 | Sedang | Batas harian dicek sebelum dicatat, jadi permintaan bersamaan bisa lolos semua | Dicatat dulu, baru dihitung menurut urutan | Selesai. 10 permintaan bersamaan dengan batas 3 meloloskan 3 |
| W5 | Sedang | Alamat IP dibaca dari bagian header yang bisa ditulis pengunjung | Dibaca dari proxy hosting | Selesai. Belum dicoba di Vercel |
| W6 | Sedang | Kalau konfirmasi telat, server menganggap gagal. Saldo demo bisa terkirim dua kali, dan buka kado bisa kehilangan catatannya | Hash disimpan sebelum menunggu, dan bagian yang sudah sampai dilewati | Selesai |
| W7 | Sedang | Beberapa server bisa memakai nomor transaksi yang sama | Nomor dibagikan lewat kunci di database | Selesai. Jalur Postgres belum dites |
| W8 | Sedang | Akun baru bisa menghabiskan gas, sehingga kado lama nggak bisa dibuka | Akun baru berhenti saat sisa gas tinggal cadangan | Selesai |
| W9 | Sedang | Refund harus diklik tiap orang | `refundMany`. Kado batal langsung mengembalikan semua uang. Setelah lewat waktu, satu klik mengembalikan uang semua orang, maksimal 20 pemberi | Selesai. Refund terjadwal belum ada |
| W10 | Sedang | Belum ada Content Security Policy | Koneksi dibatasi ke blockchain, Zama, dan server sendiri | Selesai, lolos dengan relayer asli |
| W11 | Rendah | Kado bisa dibuka di detik terakhir lalu gagal | Tombol tutup 1 menit sebelum batas | Selesai |
| W12 | Rendah | Cuma satu alamat RPC | Pindah ke node kedua kalau yang pertama mati | Selesai buat aplikasi. Library Zama masih memakai satu |
| W13 | Rendah | Setelah kontrak diganti, browser menampilkan nomor kado dari kontrak lama | Daftar kado terikat ke alamat kontrak | Selesai |

## Yang masih terbuka

| No | Tingkat | Temuan | Yang dibutuhkan |
| --- | --- | --- | --- |
| T1 | Tinggi | Belum ada transaksi asli di BSC testnet, jadi membaca angka lewat jaringan kunci Zama belum terbukti | Sekitar 0,1 tBNB di dompet deploy |
| T2 | Sedang | Pembuat kado lewat link memegang kuncinya, jadi bisa membukanya sendiri. Halaman patungan sudah memperingatkan | Keputusan: biarkan, atau wajibkan @handle buat kado patungan |
| T3 | Sedang | Kunci di browser belum dienkripsi | Keputusan: login email lewat Privy, atau cukup kode pemulihan |
| T4 | Rendah | Uang dari kado yang dibuka diam di kontrak, dan stok saham diisi di awal | Versi asli butuh pembelian saham sungguhan |

Risiko yang diterima buat testnet: siapa pun bisa patungan nol supaya jumlah pemberi naik, nama handle bisa didahului orang yang memantau antrean transaksi, dan handle nggak bisa ganti kunci.

## Cara mengeceknya

- **Kontrak:** 22 tes lolos, termasuk urutan acak yang memastikan uang masuk sama dengan uang keluar.
- **Browser:** 6 alur lolos di jaringan lokal. Refund karena lewat waktu dicoba terpisah dengan memajukan jam.
- **Zama asli:** kontrak dipasang di salinan privat BSC testnet. Bikin kado lewat browser, 5 patungan, buka kado, batal, dan refund 5 orang berhasil dengan bukti enkripsi asli dan batas hitungan asli. Yang belum bisa dicoba di sana cuma membaca angka.

---

# Audit blueprint

26 Desember 2026. Yang diaudit: blueprint versi pertama, termasuk desain kontraknya.

**Hasil:** alur produknya masuk akal, tapi ada empat celah yang bisa bikin uang hilang atau kado kosong. Keempatnya sudah diperbaiki di prototipe v3 dan diuji. Sisanya soal privasi, pengalaman pakai, dan dokumen yang belum ada.

## Celah serius

| No | Temuan | Akibat | Perbaikan | Status di MVP |
| --- | --- | --- | --- | --- |
| A1 | Pembuat kado yang bikin kunci pembuka, jadi dia juga memegangnya | Ani bisa membuka sendiri kado hasil patungan | Kado ke @handle pakai kunci sekali pakai yang cuma bisa dihitung penerima. Lihat [MECHANISM.md](MECHANISM.md#kunci-kado) | Diuji |
| A2 | cUSDCMock bisa dicetak siapa saja, dan nominal kado nggak dibatasi | Orang iseng bisa menguras stok saham. Kado orang lain terbuka tapi isinya nol | Batas $10.000, dicek dalam keadaan terenkripsi. Kelebihan otomatis balik. Sekarang per pemberi, lihat W1 | Diuji |
| A3 | Penjumlahan total bisa berputar balik ke nol kalau ada nominal raksasa | Catatan nominal lebih besar dari uang yang masuk | Yang dicek `nominal <= batas - catatan`, bukan `catatan + nominal <= batas` | Diuji |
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
| C4 | Buka kado di detik terakhir bisa gagal di blockchain | Tombol buka ditutup 1 menit sebelum batas | Selesai, lihat W11 |
| C5 | Belum ada rancangan layar kosong, nunggu, gagal, dan layar kecil | Ditulis di [USER-FLOWS.md](USER-FLOWS.md) dan [DESIGN.md](DESIGN.md) | Ada di MVP |

## Temuan awal di kode MVP

Kode dibaca 26 Desember 2026, setelah blueprint diaudit. Perbaikannya dicek lagi di kode pada hari yang sama, tapi tesnya dijalankan oleh pembuat MVP.

| No | Temuan | Perbaikan | Status |
| --- | --- | --- | --- |
| D1 | `/api/claim` dan `/api/refund` nggak punya batas harian. Orang bisa membuat banyak kado sendiri dan menghabiskan gas server | Masing-masing 300 per hari total dan 20 per alamat IP | Selesai |
| D2 | Kunci dompet dan kunci handle tersimpan tanpa enkripsi di `localStorage` | Cukup buat demo. Tambahkan login email sebelum dipakai lebih luas | Terbuka |
| D3 | Batas waktu tercepat di layar 1 hari, jadi juri nggak bisa mencoba refund karena lewat waktu | Pilihan "15 minutes, to try out refunds". Bukan 10, karena batas minimal kontrak dihitung dari blok saat kado tercatat | Selesai |
| D4 | Garis tepi kolom isian terlalu pucat: kontras 1,4:1, minimal 3:1 | Warna khusus `#8A7A9E`, kontras 3,9:1 | Selesai |
| D5 | Kartu terenkripsi nggak diikat ke nomor kado | Chain, alamat kontrak, dan nomor kado jadi data tambahan AES-GCM | Selesai |
| D6 | Tombol patungan tetap aktif walau tujuan kado nggak cocok | Tombol mati selama pengecekan dan kalau nggak cocok | Selesai |
