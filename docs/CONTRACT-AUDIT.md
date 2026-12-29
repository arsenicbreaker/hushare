# Audit smart contract

27 Desember 2026, dua putaran. Yang dicek baris per baris: `HushareGift`, `HandleRegistry`, `ConfidentialToken`, `MockERC20`, skrip deploy, dan bagian pustaka OpenZeppelin yang dipakai.

**Hasil:** nggak ada cara bagi orang luar untuk mengambil uang kado orang lain. Yang belum siap produksi ada di sisi operasional: stok habis, harga mati, uang yang terkunci, dan nggak ada tombol darurat. Semuanya sudah diperbaiki.

Ini audit internal, dibuat oleh pihak yang menulis kodenya. Uang asli tetap butuh auditor luar yang paham FHE.

## Temuan dan perbaikan

| ID | Tingkat | Temuan | Perbaikan |
| --- | --- | --- | --- |
| P1 | Tinggi | Kalau stok saham kurang, token memindahkan nol diam-diam. Kado tercatat terbuka, penerima dapat kosong, dan uangnya terkunci | Kontrak menghitung yang benar-benar terkirim. Kalau nol, penerima mendapat dolar penuh |
| P2 | Tinggi | Harga saham ditulis mati saat deploy. Begitu harga pasar bergerak, orang bisa membeli murah lewat kado dan menguras stok | Harga dibaca dari feed dengan format Chainlink saat kado dibuka. Harga basi, nol, negatif, di bawah $1, atau nggak masuk akal ditolak |
| P3 | Tinggi | Dolar dari kado yang sudah dibuka dan stok yang nggak terjual terkunci selamanya | Pemilik kontrak bisa menarik keduanya, tapi nggak pernah bisa menyentuh uang kado yang belum dibuka |
| P4 | Sedang | Nggak ada cara menghentikan uang masuk kalau ada masalah | Pemilik bisa menjeda kado dan patungan baru. Buka kado, batal, dan refund nggak bisa dijeda |
| P5 | Sedang | Penarikan setelah satu kado akan membocorkan total kado itu ke pemilik | Penarikan baru bisa setelah 10 kado terbuka. Penarikan stok hanya saat dijeda |
| P6 | Sedang | Ganti kunci handle nggak membuktikan kunci barunya ada. Salah ketik bisa membuat kado berikutnya nggak bisa dibuka siapa pun | Kunci lama dan kunci baru sama-sama harus tanda tangan |
| P7 | Sedang | Jeda daftar handle dihitung 6 blok. Blok BNB Chain makin cepat, jadi jedanya makin pendek dan pendaftaran bisa didahului | Dihitung 10 detik |
| P8 | Sedang | Komitmen handle berlaku selamanya, jadi orang bisa menimbun komitmen lalu menyerobot nama yang muncul | Komitmen hangus setelah satu jam |
| P9 | Rendah | Kontrak menerima sampai 8 saham, padahal biaya membuka kado bisa melewati batas hitungan Zama dan kado jadi nggak bisa dibuka | Maksimal 4 saham, diukur di bawah batas |
| P10 | Rendah | Alamat token kembar, desimal salah, atau feed yang nggak menjawab diterima saat deploy | Ditolak di constructor |
| P11 | Rendah | Token dan harga tiruan bisa terpasang di mainnet | Cuma bisa dipasang di BSC testnet dan jaringan lokal |
| P12 | Rendah | Patungan yang terlalu kecil untuk satu pecahan saham hilang | Penerima mendapat dolarnya |

Putaran kedua:

| ID | Tingkat | Temuan | Perbaikan |
| --- | --- | --- | --- |
| P13 | Sedang | Sumber harga nggak bisa diganti. Kalau satu saja berhenti selamanya, semua kado nggak akan pernah bisa dibuka lagi, dan penerima kehilangan kadonya | Kalau satu harga lebih tua dari 7 hari, semua kado dibayar dolar penuh. Berlaku untuk semua kado, jadi pilihan sahamnya nggak bocor |
| P14 | Sedang | Orang iseng bisa menambah banyak patungan nol dolar. Refund massal melayani yang terakhir masuk dulu, dan server berhenti total di atas 20 pemberi, jadi refund otomatis kado itu mati | Yang patungan duluan dibayar duluan, dan server selalu melayani 20 pemberi pertama. Sisanya tetap bisa minta sendiri |
| P15 | Rendah | `refundMany` melewati pemberi yang sudah dibayar tanpa batas, jadi bisa kehabisan gas | Tiap panggilan memeriksa paling banyak `max` pemberi |
| P16 | Rendah | Pemasangan jaringan lokal kadang gagal, karena ada blok yang masuk di tengah pemasangan | Blok otomatis baru dinyalakan setelah pemasangan selesai |

## Hak pemilik kontrak

| Bisa | Nggak bisa |
| --- | --- |
| Menjeda kado dan patungan baru | Menahan buka kado, batal, atau refund |
| Menarik dolar dari kado yang sudah dibuka, tiap minimal 10 kado | Mengambil dolar dari kado yang belum dibuka |
| Menarik stok yang nggak terjual, saat dijeda | Mengganti token, sumber harga, penerima, atau batas waktu |
| Memindahkan kepemilikan, dengan persetujuan pemilik baru | Melepas kepemilikan begitu saja |

Pemilik sebaiknya multisig, terpisah dari dompet deploy dan dompet pembayar gas. Isi `OWNER_ADDRESS` saat deploy.

## Yang dicek dan aman

- **Izin baca:** total kado nggak diberikan ke siapa pun. Tiap pemberi cuma bisa membaca bagiannya.
- **Tebak total:** diterima atau ditolaknya patungan cuma bergantung pada data pemberi itu sendiri.
- **Angka meluap:** batas dicek dengan pengurangan, perkalian memakai 128 bit, dan harga minimal $1 menjaga jumlah lembar muat di 64 bit.
- **Tanda tangan:** terikat ke jaringan, kontrak, nomor kado, dan penerima. Nggak bisa dipakai ulang atau diganti alamatnya.
- **Reentrancy:** status diubah sebelum transfer, dan token yang dipakai nggak memanggil balik penerima.
- **Dibayar dua kali:** catatan pemberi dihapus sebelum refund dikirim.

## Bukti tes

Catatan audit 27 Desember 2026 (sebelum PR #7 `MockShelves`):

- 40 tes kontrak lolos, termasuk 14 tes baru untuk perbaikan di atas.
- 1.000 urutan acak patungan, batal, buka, refund, dan stok habis: jumlah uang selalu cocok.
- Buka kado memakai 10,1 juta HCU dari batas 20 juta, dengan rantai terdalam 4,2 juta dari batas 5 juta. HCU adalah satuan biaya hitung Zama. Kedua batas dibaca dari kontrak Zama di BSC testnet.
- Pemindai Slither nggak menemukan masalah tingkat tinggi di kontrak kado. Peringatan sedang dan rendahnya soal pola pustaka dan pemakaian waktu blok, sudah ditinjau satu per satu.
- 36 tes browser lolos dengan kontrak baru, dan 8 dari 8 pemasangan jaringan lokal berhasil. Cara lama gagal 2 dari 8. Kado dengan stok habis juga dicoba di aplikasi, dan penerimanya mendapat $50 utuh.
- Deploy dan semua alur berhasil dengan transaksi asli di BSC testnet, termasuk membaca angka lewat jaringan Zama. Lihat [TESTNET.md](TESTNET.md).

## Pembaruan PR #7 (`MockShelves`, `MockStock`, `IStockShelves`) & Tinjauan Lanjutan (`SC-01..SC-15`)

Setelah audit 27 Desember, PR #7 memisahkan katalog saham ke kontrak modular `IStockShelves`, `MockShelves`, dan `MockStock` (438 rak x 4 saham = 1.752 saham tiruan, deploy 28 Desember di BSC testnet dan terverifikasi Sourcify API v2 `exact_match`):

- **Skor tes & HCU di `main` (`3f4685e`):** 46 tes Foundry lolos (`HushareGift.t.sol`: 34, `HandleRegistry.t.sol`: 8, `MockShelves.t.sol`: 4). Pengukuran `claim` pada kontrak rak saat ini adalah **`10.076.544` transaction HCU** (batas `20.000.000`) dengan kedalaman rantai **`3.338.064` deepest handle HCU** (batas `5.000.000`).
- **Tinjauan modul rak (`SC-01` sampai `SC-15`):** audit lanjutan mencatat batas kepercayaan menuju mainnet (`ConfidentialWrapper` UUPS proxy, kebutuhan `ReentrancyGuardTransient`, mitigasi griefing klaim `$0` pada `MIN_BATCH = 10`, penanganan `try/catch` blocklist di `refundMany`, dan `MIN_BATCH` escape hatch saat `paused`) serta temuan hardening langsung pada `MockShelves`, `HushareGift`, dan `HandleRegistry`:
  - Perbaikan yang sudah disiapkan di branch pendamping `fix/contract-hardening-minimal` (49 tes Foundry): pindah kepemilikan `MockShelves` ke `Ownable2Step`, validasi harga `>= 100` sen, ticker tak kosong, dan batas `uint16` rak pada `addStocks`, guard `vault != address(0)` pada `setVault`, fungsi `preparedCount()` dan `balancesOfPage()`, pembacaan tunggal `shelves.pricesOf` di `claim` dan `shelfOf`, guard `!FHE.isInitialized(amount)` di `withdrawStock`, `refundsLeft(id) == 0` saat kado `Claimed`, serta `delete committedAt[commitment]` saat `HandleRegistry.register`.
  - Temuan arsitektural mainnet tetap dicatat pada bagian terbuka di bawah dan di [ROADMAP.md](ROADMAP.md#mainnet-blueprint-q1-2027-zama-bsc-mainnet).

## Yang masih terbuka

| No | Tingkat | Hal | Yang dibutuhkan |
| --- | --- | --- | --- |
| O2 | Tinggi | Belum ada audit dari pihak luar | Auditor yang paham FHE, sebelum uang asli |
| O3 | Tinggi | Saham asli dan sumber harganya belum ada. Feed di testnet masih tiruan | Kerja sama dengan penerbit token saham, dan izin hukumnya |
| O4 | Sedang | Pemilik yang membuka 9 kado buatannya sendiri masih bisa menghitung total kado ke-10 | Diterima. Butuh rancangan lain untuk menutupnya |
| O5 | Sedang | Orang bermodal besar bisa menebak sisa stok dengan membuka kado sendiri | Isi stok jauh di atas ukuran kado biasa |
| O6 | Sedang | Kado lewat link bisa dibuka pembuatnya | Diperingatkan di layar patungan. Kado ke @handle nggak kena |
| O7 | Sedang | Semua kado bergantung pada jaringan Zama, yang kontraknya bisa diubah Zama | Pantau pengumuman Zama |
| O8 | Rendah | Kalau satu harga saham basi, semua kado tertutup sementara, paling lama 7 hari | Disengaja. Menutup kado tertentu saja akan membocorkan isinya. Lewat batas waktu, uang balik |
| O9 | Rendah | Transfer biasa ke alamat kontrak, di luar aplikasi, nggak tercatat dan nggak bisa balik | Aplikasi selalu memakai cara yang benar |
| O10 | Rendah | Pecahan saham setelah stock split perlu ditangani penerbit | Dicek saat memilih token asli |
| O11 | Sedang | Handle dipakai siapa yang daftar duluan. Kontrak nggak membuktikan @budi itu benar-benar Budi | Pemberi mengecek handle langsung ke orangnya. Ke depan bisa diikat ke akun yang terverifikasi |
| O12 | Sedang | Handle yang kuncinya hilang nggak bisa dipulihkan | Kode pemulihan di aplikasi |
| O13 | Sedang | Batas umur harga 1 jam nggak cocok untuk feed yang libur saat bursa tutup | Disetel per feed waktu memilih sumber harga asli |
