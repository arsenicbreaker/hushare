# Rencana kerja Hushare

Batas hackathon 15 Januari 2027, 23:59 UTC atau 16 Januari 06:59 WIB. Target submit 13 Januari.

## Tahapan

```mermaid
gantt
  dateFormat YYYY-MM-DD
  axisFormat %d/%m
  section Kontrak
  Kontrak dan website lokal selesai :milestone, 2026-12-26, 0d
  Deploy dan transaksi asli :a2, 2026-12-27, 2026-12-30
  Cek 1 kado asli di testnet :milestone, 2026-12-30, 0d
  section Website
  Pasang di web, login email :b1, 2026-12-30, 2027-01-06
  Cek 2 jalan di web :milestone, 2027-01-06, 0d
  Kado contoh :b2, 2027-01-06, 2027-01-09
  Fitur dikunci :milestone, 2027-01-09, 0d
  section Materi
  Tes orang luar dan perbaikan :c1, 2027-01-09, 2027-01-12
  Video, README, thread X :c2, 2027-01-09, 2027-01-13
  Submit :milestone, 2027-01-13, 0d
```

## Pekerjaan

| Tahap | Pekerjaan | Acuan |
| --- | --- | --- |
| Selesai di lokal | Kontrak, website, handle, halaman bukti | F02 sampai F13 |
| 1 | Isi dompet tes, deploy, verifikasi, transaksi asli | Semua alur uang |
| 2 | Pasang di Vercel, login email dan pemulihan akun | F01 |
| 3 | Kado contoh | F14 |
| 4 | Tes orang luar, video, README Inggris, thread X, form | Syarat submit |

## Titik keputusan

| Tanggal | Harus terbukti | Kalau gagal |
| --- | --- | --- |
| 30 Desember | Satu kado dibuka dan satu di-refund dengan transaksi asli | Turun ke 3 saham, lalu jenis saham dibuat publik |
| 6 Januari | Orang baru menyelesaikan alur link di web | P1 dicoret. Login email boleh diganti cadangan kunci |
| 9 Januari | Semua P0 jalan | Yang belum jalan disembunyikan, bukan dipajang setengah jadi |
| 12 Januari | Syarat boleh submit terpenuhi | Pakai 13 dan 14 Januari cuma buat perbaikan |

## Risiko

| Risiko | Peluang | Tindakan |
| --- | --- | --- |
| Transaksi asli berbeda dari simulasi | Sedang | Dites pertama, begitu dompet tes terisi |
| Layanan Zama testnet lambat atau mati | Sedang | Tahap proses yang jelas, dan video |
| Versi paket bentrok | Sedang | Kunci versi, tes dengan transaksi asli |
| Login email nggak selesai | Sedang | Tombol simpan dan pulihkan kunci akun |
| Dompet server kosong | Sedang | Peringatan saldo dan batas harian |
| Bentrok nama dengan hushare.space | Rendah buat hackathon | Pakai domain dan logo berbeda, cek merek sebelum rilis |
| Lawan menambah kado saham | Rendah | Cek ulang 6 dan 12 Januari |

## Yang dikumpulkan

- [x] Kontrak di BSC testnet, terverifikasi (`exact_match` Sourcify API v2, 29 Desember 2026)
- [x] Website demo (`https://hushare.web.id`, `/api/health` 200 OK)
- [ ] Repo publik dengan README dan dokumentasi bahasa Inggris (siap di branch `docs/audit-sync-minimal`, menunggu merge ke `main`)
- [ ] Video pitch tiga menit
- [ ] Thread atau artikel X
- [ ] Form HackQuest dengan keempat link

Hadiah dan syarat dari [halaman hackathon](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon).

## Jawaban buat juri

| Kriteria Zama | Bukti utama |
| --- | --- |
| Use case | Tiga masalah di [PRD.md](PRD.md#masalah) dan pembuka video |
| Confidentiality design | [Siapa tahu apa](SECURITY-PRIVACY.md#siapa-tahu-apa) dan halaman bukti |
| End-to-end functionality | Tautan transaksi E01, E02, E03, dan E05 |
| User experience | Hasil tes lima orang luar |
| Mainnet readiness | [Yang masih terbuka](AUDIT.md#yang-masih-terbuka), ditulis jujur |

## Mainnet Blueprint (Q1 2027, Zama BSC Mainnet)

- **Target jaringan:** Zama BSC Mainnet dijadwalkan Q1 2027 (testnet Zama di BSC baru live 15 Desember 2026).
- **Swap modular `IStockShelves`:** arsitektur rak terpisah memungkinkan penggantian `MockShelves` ke adapter aset nyata tanpa mengubah inti `HushareGift`:
  - `OndoShelves` (jalur utama): integrasi Ondo Global Markets (`AAPLon`, `TSLAon`, `NVDAon`, `QQQon`) dengan dukungan mint/redeem 24/7.
  - `BStocksShelves` / `XStocksShelves` (alternatif sekunder): dukungan penerbit teregulasi lain seperti Dinari, Backed, dan Swarm.
- **Checklist hardening mainnet:**
  - Escape hatch `MIN_BATCH` saat kontrak dalam status `paused` agar dana dan sisa stok tetap dapat diselamatkan.
  - Mitigasi griefing klaim `$0` (batas minimum kontribusi atau syarat nilai kado sebelum dihitung dalam batch).
  - Penanganan `try/catch` terhadap blocklist `cUSDC` di `refundMany` agar satu alamat terblokir tidak macetkan refund pemberi lain.
  - Perlindungan `ReentrancyGuardTransient` pada alur transfer dan klaim.
  - Tata kelola multisig + timelock untuk fungsi admin dan parameter protokol.
  - Audit eksternal penuh khusus kontrak FHEVM sebelum peluncuran.
  - Kajian legal dan merek dagang (trademark) untuk penamaan saham dan tampilan penerbit.
