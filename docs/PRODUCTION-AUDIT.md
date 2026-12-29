# Audit kesiapan produksi

28 Desember 2026. Yang dicek: kode di `main` 191a041 ditambah perbaikan di branch `fix/production-audit`, kontrak di BSC testnet, dan syarat track Zama. Ini audit internal, bukan pengganti auditor luar.

## Jawaban singkat

| Pertanyaan | Jawaban |
| --- | --- |
| Sesuai kebutuhan hackathon? | Kode dan kontraknya sudah. Yang kurang ada di pengumpulan, lihat di bawah |
| Sudah jadi ERP lengkap? | Bukan ERP. Hushare aplikasi kado saham untuk orang umum. Modul akuntansi, HR, atau gudang nggak dibutuhkan track ini |
| Siap demo publik di testnet? | Ya, setelah server live diperbarui dan dompet gasnya diisi |
| Siap uang asli dan pengguna massal? | Belum. Penghalang utamanya di luar kode: Zama belum ada di mainnet BNB Chain, sahamnya masih tiruan, dan belum ada audit luar maupun izin hukum |

## Syarat track Zama

Batasnya 15 Januari 2027, 23:59 UTC. Sumber: [halaman hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon).

| Syarat | Status |
| --- | --- |
| Kontrak jalan di BSC testnet | Ada. Deploy 28 Desember (`0x35427372...`, `MockShelves`, `HandleRegistry`) aktif, nggak dijeda, harga terbaca, dan terverifikasi **Sourcify API v2 `exact_match`** (29 Des 2026) |
| Kode kontrak dan website, dengan dokumentasi | Ada. Dokumentasi bahasa Inggris lengkap di `/docs` (200 OK) dan di `README.md` root |
| Demo web yang jalan | Live di `https://hushare.web.id`: `/api/health` 200 OK, `SPONSOR_PRIVATE_KEY` aktif, login Google/email Privy menyala, dan katalog 1.752 saham (438 rak) aktif |
| Video pitch 3 menit | Belum. Baru ada film 46 detik |
| Thread atau artikel X | Belum |

## Temuan dan perbaikan

| ID | Tingkat | Temuan | Perbaikan |
| --- | --- | --- | --- |
| R1 | Tinggi | Pengecekan refund membaca ulang semua kado sejak kado terbuka yang paling lama, tiap menit. Dengan ratusan ribu kado, node akan kewalahan dan refund berhenti | Di atas 500 kado terbuka, tiap menit cuma kado baru dan yang lewat waktu yang dibaca. Kado batal yang refund langsungnya gagal ditemukan paling lama 30 menit kemudian |
| R2 | Tinggi | Handle baru mencari kado dari kado nomor 1. Makin banyak kado, makin lama pengguna baru menunggu | Pencarian mulai dari nomor kado saat handle didaftarkan |
| R3 | Sedang | Permintaan yang gagal nggak dibatasi, padahal tiap permintaan tetap memakai node dan database | Maksimal 60 permintaan per menit per alamat IP |
| R4 | Sedang | Isi permintaan dibaca penuh sebelum ukurannya dicek, jadi memori server bisa dipenuhi | Berhenti membaca di 16.000 byte |
| R5 | Sedang | Jatah harian balik walaupun pendaftaran handle sudah memakan gas, jadi bisa diulang | Jatah nggak balik setelah ada transaksi yang dibayar |
| R6 | Sedang | Tabel `usage` tumbuh terus, dan penghapusan IP membaca seluruh tabel di tiap permintaan | Baris lama dihapus setelah 2 hari, dan ada indeks khusus |
| R7 | Sedang | Nggak ada cara memantau server. Database dan dompet gas yang mati baru ketahuan dari keluhan pengguna | `GET /api/health` menjawab 503 kalau database, blockchain, harga, atau gas bermasalah |
| R8 | Sedang | Halaman depan dan docs ikut memuat pustaka enkripsi dan dompet | JavaScript halaman depan turun dari 482 KB ke 190 KB, terkompresi |
| R9 | Sedang | Belum ada kebijakan privasi dan syarat pakai. Google memintanya untuk verifikasi login | `/docs/privacy-policy` dan `/docs/terms`. Perlu dicek ahli hukum sebelum memakai uang asli |
| R10 | Sedang | 4 celah yang diketahui di paket bawaan Privy | 3 ditutup dengan versi baru. Sisa `zod` di komponen WalletConnect yang nggak dipakai Hushare |
| R11 | Rendah | Batas 300 per hari ditulis mati di kode | `DAILY_LIMIT_TOTAL` |
| R12 | Rendah | Kunci sponsor tanpa awalan `0x` membuat server menjawab error umum | Diterima dengan atau tanpa `0x`, dan kunci yang salah ditulis jelas di log |
| R13 | Rendah | Halaman yang rusak tampil dengan layar bawaan, dan judul tab sama di semua halaman aplikasi | Ada halaman error dan judul per halaman |

Setelah audit ini, `main` mendapat kontrak baru untuk semua saham (PR 7). Kontrak baru itu belum diaudit baris per baris di sini. Di versi yang diaudit, kontraknya nggak diubah. Nggak ada temuan baru di kontrak di luar daftar terbuka di [CONTRACT-AUDIT.md](CONTRACT-AUDIT.md).

## Hasil tes

Catatan audit awal 28 Desember (`main` `191a041` + `fix/production-audit`):

- Kontrak: 40 dari 40 lolos (sebelum PR #7 `MockShelves`).
- Kunci dan kartu: 12 dari 12 lolos.
- Browser, ukuran HP dan desktop: 63 lolos, 7 dilewati karena cuma berlaku di satu ukuran atau butuh login Privy. Tes aplikasi diulang dengan login Privy menyala: 35 lolos, 1 dilewati.
- Refund otomatis: dua kado lewat waktu kembali dalam 40 detik, dan kado di antaranya yang masih terbuka nggak tersentuh.
- Beban: 50 akun baru bersamaan berhasil semua dalam 8,7 detik di jaringan lokal. Di jaringan asli lebih lambat, belum diukur.
- Aksesibilitas otomatis (axe, WCAG 2.2 AA) di 16 halaman: bersih di desktop. Di HP ada satu peringatan kontras di daftar halaman depan, yang diduga muncul karena teksnya masih dalam animasi masuk.

Pembaruan basis `main` (`3f4685e`, CI run `52354154813` hijau):

- **Foundry:** 46 tes lolos (`HushareGift`: 34, `HandleRegistry`: 8, `MockShelves`: 4).
- **`@hushare/shared`:** 18 tes lolos (`keys`: 10, `stocks`: 6, `card`: 2).
- **Playwright E2E:** 37 tes (`app`: 19, `gift`: 14, `api`: 4) dijalankan di ukuran desktop dan mobile.
- **Patch hardening staged:** branch `fix/contract-hardening-minimal` (49 tes Foundry) dan `fix/audit-p0-minimal` (perbaikan P0/P1 backend, security, dan frontend + 22 tes shared + `LICENSE` MIT).

Belum dites: iPhone dan Android sungguhan, Safari, Firefox, pembaca layar, lebih dari 500 kado terbuka, dan alur batal/refund versi 28 Desember langsung di testnet.

## Batas kapasitas sekarang

- Semua transaksi server antre di satu dompet. Untuk pengguna massal perlu beberapa dompet sponsor.
- Tiap akun baru memakai sekitar 0,002 tBNB. Saldo 0,107 tBNB cukup untuk sekitar 40 akun.
- Batas 300 per hari per jenis berlaku untuk semua orang bersama.
- Privy masih mode development, maksimal 150 pengguna.
- Satu patungan makan waktu sekitar 45 detik di jaringan Zama.
- Pemulihan akun di browser baru tetap mencari dari kado nomor 1. Di atas puluhan ribu kado perlu indeks khusus.

## Jalan ke produksi

| Urutan | Pekerjaan | Siapa |
| --- | --- | --- |
| 1 | Isi kunci sponsor, perbarui server, pantau `/api/health` | Pemegang server |
| 2 | Video 3 menit, thread X, form HackQuest | Tim |
| 3 | Tes dengan 5 orang luar di HP sungguhan | Tim |
| 4 | Tunggu Zama di mainnet BNB Chain, [ditargetkan 2027](https://theblock.co/news/ecosystems/2026-12-15-zama-expands-beyond-ethereum-with-confidential-tokens-bnb-chain-targets-2027-mainnet-launch-455300) | Zama |
| 5 | Penerbit saham token yang mengizinkan kado dan token rahasia, plus sumber harga asli | Tim dan penerbit |
| 6 | Badan usaha, nasihat hukum sekuritas, pajak, dan pemeriksaan negara pengguna | Tim dan ahli hukum |
| 7 | Audit luar yang paham FHE, lalu bug bounty | Auditor |
| 8 | Pemilik kontrak pindah ke multisig, beberapa dompet sponsor, cadangan database, jadwal jaga | Tim |
