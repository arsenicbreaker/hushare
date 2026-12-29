# Audit Hushare

Audit kode menyeluruh, 26 Desember 2026: kontrak, enkripsi, server, dompet gas, kunci di browser, dan rencana deploy. Ini audit internal, bukan pengganti audit pihak luar.

**Hasil:** satu celah kritis di privasi, dan sudah ditutup. Nggak ada jalan yang ditemukan buat mengambil uang orang lain dari kontrak. Semua yang bisa dikerjakan di kode sudah selesai. Yang tersisa cuma yang butuh dana testnet, hosting, atau saham sungguhan.

## Temuan, dari yang paling berat

| No | Tingkat | Temuan | Perbaikan | Status |
| --- | --- | --- | --- | --- |
| W1 | Kritis | Batas $10.000 dihitung dari total kado. Orang luar bisa mengirim nominal sedikit di bawah batas, melihat mana yang ditolak, lalu menebak total. Dengan mengulangnya setelah tiap patungan, nominal tiap teman juga ketahuan | Batas dihitung dari catatan pemberi sendiri | Selesai, ada tesnya. Tes itu gagal di kontrak lama |
| W2 | Tinggi | Kartu dan data pembuka kado ke handle cuma ada di server. Kalau database hilang, kado nggak bisa dibuka. Server juga tahu kado mana buat siapa | Semua disimpan di kontrak. Browser penerima mencari kadonya sendiri. API kartu dan kotak masuk dihapus | Selesai |
| W3 | Tinggi | Kunci cuma ada di satu browser. Data browser terhapus berarti saldo dan handle hilang | Kode pemulihan di `/app/account` | Selesai |
| W4 | Sedang | Batas harian dicek sebelum dicatat, jadi permintaan bersamaan bisa lolos semua | Dicatat dulu, baru dihitung menurut urutan | Selesai. 10 permintaan bersamaan dengan batas 3 meloloskan 3 |
| W5 | Sedang | Alamat IP dibaca dari bagian header yang bisa ditulis pengunjung | Dibaca dari proxy hosting | Selesai. Belum dicoba di Vercel |
| W6 | Sedang | Kalau konfirmasi telat, server menganggap gagal. Saldo demo bisa terkirim dua kali, dan buka kado bisa kehilangan catatannya | Hash disimpan sebelum menunggu, dan bagian yang sudah sampai dilewati | Selesai |
| W7 | Sedang | Beberapa server bisa memakai nomor transaksi yang sama | Nomor dibagikan lewat kunci di database | Selesai. Dites dengan dua server dan satu Postgres |
| W8 | Sedang | Akun baru bisa menghabiskan gas, sehingga kado lama nggak bisa dibuka | Akun baru berhenti saat sisa gas tinggal cadangan | Selesai |
| W9 | Sedang | Refund harus diklik tiap orang | `refundMany`. Kado batal langsung mengembalikan semua uang. Setelah lewat waktu, satu klik mengembalikan uang semua orang, maksimal 20 pemberi. Server juga mengecek kado yang lewat waktu tiap menit | Selesai. Tanpa klik, uang kembali dalam 58 detik |
| W10 | Sedang | Belum ada Content Security Policy | Koneksi dibatasi ke blockchain, Zama, dan server sendiri | Selesai, lolos dengan relayer asli |
| W11 | Rendah | Kado bisa dibuka di detik terakhir lalu gagal | Tombol tutup 1 menit sebelum batas | Selesai |
| W12 | Rendah | Cuma satu alamat RPC | Pindah ke node kedua kalau yang pertama mati | Selesai, termasuk library Zama. Dites dengan node pertama mati |
| W13 | Rendah | Setelah kontrak diganti, browser menampilkan nomor kado dari kontrak lama | Daftar kado terikat ke alamat kontrak | Selesai |
| W14 | Sedang | Kunci di browser dan kode pemulihan nggak dienkripsi | Password pilihan pengguna. Tanpa password itu, salinan data dan kodenya nggak berguna | Selesai. Password nggak wajib |
| W15 | Sedang | Pembuat kado lewat link bisa membukanya sendiri, dan peringatannya gampang terlewat | Pemberi harus melewati layar peringatan dulu. Halaman bikin kado menyarankan @handle | Selesai sebagai peringatan. Kado @handle tetap satu-satunya yang benar-benar terkunci |
| W16 | Rendah | Orang yang memantau antrean transaksi bisa mendahului pendaftaran handle | Daftar dua langkah: komitmen rahasia dulu, namanya dibuka 10 detik kemudian | Selesai, ada tesnya |
| W17 | Rendah | Handle nggak bisa ganti kunci setelah kodenya bocor | Tombol "New handle key" di `/app/account`. Kado lama tetap bisa dibuka | Selesai, ada tesnya |
| W18 | Rendah | Izin membaca angka tersimpan di browser tanpa password | Izin cuma disimpan di memori sampai halaman ditutup | Selesai |

## Yang masih terbuka

| No | Tingkat | Temuan | Yang dibutuhkan |
| --- | --- | --- | --- |
| T2 | Rendah | Pembacaan alamat IP dan jadwal refund belum dicoba di Vercel. Jadwalnya sekali sehari | Website dipasang di hosting |
| T3 | Rendah | Stok saham diisi di awal dan harganya tiruan | Versi asli butuh saham dan sumber harga sungguhan. Lihat [CONTRACT-AUDIT.md](CONTRACT-AUDIT.md) |

Risiko yang diterima: siapa pun bisa patungan nol supaya jumlah pemberi naik. Kontrak nggak bisa menolaknya tanpa membocorkan apakah sebuah nominal nol. Ganti kunci handle juga nggak memindahkan saldo, jadi kode lama tetap menguasai dompetnya.

## Cara mengeceknya

Catatan historis audit 26 Desember 2026:

- **Kontrak (26 Des):** 40 tes lolos, termasuk urutan acak yang memastikan uang masuk sama dengan uang keluar.
- **Browser (26 Des):** 9 alur lolos di jaringan lokal dengan database Postgres. Refund karena lewat waktu dicoba terpisah dengan memajukan jam.
- **Zama asli:** kontrak dipasang di salinan privat BSC testnet. Bikin kado lewat browser, 5 patungan, buka kado, batal, dan refund 5 orang berhasil dengan bukti enkripsi asli dan batas hitungan asli. Yang belum bisa dicoba di sana cuma membaca angka.

Pembaruan verifikasi per `main` (`3f4685e`, 29 Desember 2026):

- **CI GitHub (`.github/workflows/ci.yml`, run `52354154813`):** hijau penuh pada seluruh job (`contracts`, `web`, `e2e`).
- **Foundry (`packages/contracts/test/`):** 46 tes lolos (`HushareGift`: 34, `HandleRegistry`: 8, `MockShelves`: 4).
- **`@hushare/shared` (Vitest):** 18 tes lolos (`keys`: 10, `stocks`: 6, `card`: 2).
- **Playwright E2E (`apps/web/e2e/`):** 37 tes (`app`: 19, `gift`: 14, `api`: 4) dijalankan di ukuran desktop dan mobile.
- **Live demo (`https://hushare.web.id`):** online dengan `SPONSOR_PRIVATE_KEY` aktif, login Google/email Privy menyala, `/api/health` 200 OK, dan `/docs` 200 OK.
- **Patch hardening staged (di branch pendamping, belum digabung ke `main`):** `fix/contract-hardening-minimal` menambah 3 tes kontrak (menjadi 49 tes Foundry), dan `fix/audit-p0-minimal` menambah perbaikan P0/P1 backend serta 4 tes `@hushare/shared` (menjadi 22 tes shared) plus file `LICENSE` MIT.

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
