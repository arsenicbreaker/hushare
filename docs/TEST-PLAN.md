# Rencana tes Hushare

## Hasil sekarang

Catatan awal oleh pembuat MVP (27 Desember 2026):

- 40 tes kontrak lolos dengan Foundry dan enkripsi tiruan.
- 16 alur di browser lolos di jaringan lokal, masing-masing di layar HP dan desktop: 9 alur kado dan 7 alur masuk, menu, dan keluar.
- Deploy dan semua aksi kontrak lolos di salinan privat BSC testnet dengan bukti enkripsi asli.
- Semua alur lolos dengan transaksi asli di BSC testnet, lihat [TESTNET.md](TESTNET.md).

Status terbaru pada `main` (`3f4685e`, CI GitHub run `52354154813` hijau):

- **Foundry (`packages/contracts`):** 46 tes lolos (`HushareGift`: 34, `HandleRegistry`: 8, `MockShelves`: 4). Di branch hardening `fix/contract-hardening-minimal`: 49 tes Foundry.
- **`@hushare/shared` (Vitest):** 18 tes lolos (`keys`: 10, `stocks`: 6, `card`: 2). Di branch `fix/audit-p0-minimal`: 22 tes shared.
- **Playwright E2E (`apps/web/e2e`):** 37 tes (`app`: 19, `gift`: 14, `api`: 4) dijalankan di viewport desktop dan mobile.
- **Live demo (`https://hushare.web.id`):** `/api/health` 200 OK, `/docs` 200 OK, login Google/email Privy aktif.

Perintahnya dari folder utama: `npm test` buat kontrak dan kunci kado, `npm run test:e2e` buat alur di browser. Yang kedua butuh `npm run chain:local` jalan dulu.

## Tes kontrak

| ID | Yang dites | Tes di kode |
| --- | --- | --- |
| K01 | Tiga pemberi, buka, jumlah lembar benar, tiga saham lain nol | Ada |
| K02 | Pemberi lain nggak bisa membaca nominal | Ada |
| K03 | Total nggak bisa dibaca pembuat, pilihan nggak bisa dibaca pemberi | Ada |
| K04 | Pembuat nggak bisa membuka kado ke handle | Ada, di tes kunci web |
| K05 | Tanda tangan buat alamat lain ditolak | Ada |
| K06 | Buka dua kali ditolak | Ada |
| K07 | Buka setelah batas waktu ditolak | Ada |
| K08 | Refund dua kali atau setelah dibuka ditolak | Ada |
| K09 | Refund dipicu orang lain, uang tetap ke pemberi, nominal persis | Ada |
| K10 | Satu pemberi melewati $10.000 di satu kado tercatat nol dan uang balik | Ada |
| K11 | Nominal melebihi saldo tercatat nol | Ada |
| K12 | Batal cuma oleh pembuat, lalu refund | Ada |
| K13 | Batas waktu terlalu pendek atau panjang ditolak | Ada |
| K14 | Kado kosong nggak bisa dibuka | Ada |
| K15 | Pilihan di luar daftar jadi saham pertama | Ada |
| K16 | Handle nggak bisa direbut atau ditimpa | Ada |
| K17 | Cuma token dolar yang bisa melaporkan patungan | Ada |
| K18 | Tanda tangan dari kontrak atau chain lain ditolak | Ada |
| K19 | Urutan acak patungan, batal, buka, dan refund tetap menjaga jumlah uang | Ada, 64 urutan acak di dua kado, termasuk stok habis |
| K20 | Orang luar nggak bisa menebak total lewat patungan yang ditolak | Ada |
| K21 | Refund sekaligus membayar semua orang satu kali, dan lima orang muat di batas hitungan Zama | Ada |
| K23 | Handle nggak bisa didahului, dan cuma kunci yang berlaku yang bisa menggantinya | Ada |
| K22 | Data pembuka yang salah dan kartu kepanjangan ditolak, daftar kado terbaca per halaman | Ada |
| K24 | Stok habis atau nominal terlalu kecil: penerima mendapat dolar penuh | Ada |
| K25 | Harga basi, nol, negatif, atau nggak masuk akal menutup kado, refund tetap jalan | Ada |
| K26 | Jeda cuma menghentikan uang masuk | Ada |
| K27 | Pemilik cuma bisa menarik hasil kado yang sudah dibuka, tiap minimal 10 kado | Ada |
| K28 | Ganti kunci handle butuh tanda tangan kunci baru, dan komitmen lama hangus | Ada |
| K29 | Konfigurasi salah dan token tiruan di mainnet ditolak saat deploy | Ada |
| K30 | Sumber harga berhenti lebih dari 7 hari: semua kado dibayar dolar, dan pemilik nggak dapat apa-apa | Ada |
| K31 | Patungan nol dolar dari orang iseng nggak menunda refund pemberi asli | Ada |

## Tes kunci kado

- Pembuat dan penerima menghitung alamat kado yang sama.
- Dua kado buat orang yang sama punya kunci berbeda.
- Rahasia di link patungan nggak bisa membuka kartu.
- Kartu dari satu kado nggak bisa dibuka di kado lain.
- Kunci dari registry yang bukan titik kurva sah ditolak di browser.
- Contoh tetap (test vector) disimpan supaya versi baru nggak mengubah hasil.

## Tes API

- Klaim yang sama dikirim dua kali cuma menghasilkan satu transaksi.
- Tanda tangan salah ditolak sebelum memakai gas.
- Permintaan bersamaan nggak bisa menembus batas harian, dan satu alamat cuma dapat saldo demo sekali.
- Dua klaim bersamaan nggak bentrok nomor transaksi.
- Log diperiksa: nggak ada nominal, kunci, atau isi `#`.

## Tes alur di browser

| ID | Alur | Lulus kalau | Otomatis |
| --- | --- | --- | --- |
| E01 | Tiga akun patungan, lalu dibuka lewat link | Saham benar, orang kedua ditolak, bisa dibuka lagi setelah koneksi putus | Ada |
| E02 | Kado ke handle | Tujuan tercek, pembuat nggak bisa membuka | Ada |
| E03 | Kado dibatalkan | Semua uang kembali persis | Ada |
| E04 | Nominal melebihi saldo, saat bikin kado dan patungan | Peringatan langsung tampil dan tombol mati | Ada |
| E08 | Tombol kembali dan muat ulang saat bikin kado | Mundur satu layar, isian tetap ada; muat ulang mulai dari awal | Ada |
| E05 | Kado lewat waktu | Semua uang kembali persis, termasuk pemberi yang nggak klik | Dicoba manual 26 Desember |
| E10 | Password akun | Data di browser terenkripsi, password salah ditolak, kode butuh password | Ada |
| E11 | Ganti kunci handle | Kode lama nggak bisa membuka kado baru, kado lama tetap terbuka | Ada |
| E09 | Kode pemulihan | Saldo dan kado pindah ke browser lain, kode terpotong ditolak | Ada |
| E12 | Login Google dan email, masing-masing di dua browser | Alamat dan saldo sama, handle kembali setelah diketik, sesi Privy tertutup | Manual, karena butuh akun Google dan email asli. Rumus kuncinya dites otomatis |
| E06 | Halaman ditutup di tengah patungan | Hasil akhirnya benar saat dibuka lagi | Belum |
| E07 | Relayer Zama atau dompet server nggak jalan | Pesan jelas, nggak ada layar macet | Belum |

Jalankan di Chrome Android, Safari iPhone, dan Chrome komputer. Lebar 360, 768, dan 1280 px. Ulangi E01 dengan keyboard saja dan dengan pembaca layar.

## Tes orang luar

9 sampai 12 Januari, lima orang yang belum pernah melihat Hushare. Tugasnya: bikin kado, ikut patungan, buka kado. Jangan dibantu.

Setelah selesai, tanya: "Siapa saja yang bisa melihat nominalmu?" Kalau dua orang atau lebih salah menjawab, teks privasinya harus diperbaiki.

## Syarat boleh submit

- [x] Semua tes P0 lolos di alamat kontrak final (CI `3f4685e` hijau: 46 Foundry, 18 shared, 37 E2E)
- [ ] E01, E02, E03, dan E05 punya tautan transaksi asli di versi 28 Desember (E01 sudah di 28 Des; E01, E02, E03, E05 lengkap di versi 27 Des)
- [x] Kode kontrak terverifikasi (`exact_match` Sourcify API v2 pada 29 Des 2026 untuk `HushareGift`, `MockShelves`, dan `HandleRegistry`)
- [ ] Dompet server cukup buat minimal 200 kado
- [ ] Website dicoba dari perangkat bersih dan jaringan lain
