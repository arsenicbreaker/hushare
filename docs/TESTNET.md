# Hushare di BSC testnet

Dipasang ulang dan dites 28 Desember 2026, chain ID 97, dengan 1.752 saham di 438 rak. Semua saham dan harganya tiruan. Rak saham belum termasuk di [audit kontrak](CONTRACT-AUDIT.md) sebelumnya.

## Alamat kontrak

| Kontrak | Alamat | Transaksi deploy |
| --- | --- | --- |
| HushareGift | [`0x354273727043c67907Db7F614C2203bF066aB939`](https://testnet.bscscan.com/address/0x354273727043c67907Db7F614C2203bF066aB939) | [`0xedd483de…`](https://testnet.bscscan.com/tx/0xedd483de536f9236eb919681ba6a4089dc862f32aeb68538a8e078fccd781361) |
| MockShelves, semua saham | [`0xFfA93e9C67E7907386aCA8328F51886AB75B067a`](https://testnet.bscscan.com/address/0xFfA93e9C67E7907386aCA8328F51886AB75B067a) | [`0x5c21ee8d…`](https://testnet.bscscan.com/tx/0x5c21ee8dfca9a3b1a2fe5fd654196ab362743c4239446bcc6699079d4373ff8c) |
| HandleRegistry | [`0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87`](https://testnet.bscscan.com/address/0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87) | [`0x66ec1db1…`](https://testnet.bscscan.com/tx/0x66ec1db1f9469bc7c6b726d8eb5675d4a8283a66617ac2c8e47ced87020cc8fe) |
| cUSDCMock, punya Zama | [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) | |
| USDCMock, punya Zama | [`0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC`](https://testnet.bscscan.com/address/0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC) | |

Token tiap saham dibuat otomatis waktu raknya pertama dipakai (`cmTICKER` di on-chain, `mTICKER` di UI). Pemilik kontrak dompet deploy, `0x9aE4c18A5b8325F3027226B89dba209c6e10a4bC`. Status Sourcify API v2 (diverifikasi 29 Desember 2026, `exact_match` creation + runtime):

- `HushareGift`: [`0x354273727043c67907Db7F614C2203bF066aB939`](https://repo.sourcify.dev/97/0x354273727043c67907Db7F614C2203bF066aB939) (`matchId: 64279270`)
- `MockShelves`: [`0xFfA93e9C67E7907386aCA8328F51886AB75B067a`](https://repo.sourcify.dev/97/0xFfA93e9C67E7907386aCA8328F51886AB75B067a) (`matchId: 64279273`)
- `HandleRegistry`: [`0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87`](https://repo.sourcify.dev/97/0xa32D607a4c3FFA2E2c1d34DDcD932cE386934E87) (`matchId: 64279256`)

Handle dan kado dari versi sebelumnya nggak ikut pindah. Handle harus didaftarkan lagi.

## Tes versi ini

Lewat aplikasi yang sama, dengan jaringan Zama asli.

| Langkah | Transaksi | Gas |
| --- | --- | --- |
| Kado 2: bikin, lewat link | [`0x9f588a3c…`](https://testnet.bscscan.com/tx/0x9f588a3c95470544b61aefad29ae3eeda23fa511f8c05cf3c84e86b37b7de709) | 741.914 |
| Kado 2: patungan $50 | [`0x866558aa…`](https://testnet.bscscan.com/tx/0x866558aa7c9a7e6ac2c041de7ea693b7e4640ff8598a2593e9bc298d7c548ad5) | 1.135.907 |
| Kado 2: patungan $30 | [`0xadf60758…`](https://testnet.bscscan.com/tx/0xadf607587943fde8a5cf3fe5746c2d2125aa6ddfa36e18d4a815f8daadd7bf3e) | 1.118.803 |
| Kado 2: dibuka, isinya 0,579878 mNVDA senilai $80 | [`0x90f276dd…`](https://testnet.bscscan.com/tx/0x90f276dd248eabf12ba7366bff60e053fb243b397586cff4a8af776e8f8ca400) | 2.465.411 |

Kado pertama dari sebuah rak lebih mahal, karena sekalian membuat empat tokennya: 2.214.975 gas ([`0x84951a8d…`](https://testnet.bscscan.com/tx/0x84951a8d32f9448d0e482ad32911d1ddb23bb745294d8738c2ce613e557a5cd9)).

Belum dites di testnet untuk versi ini: batal, refund, kado ke @handle, dan rak selain yang pertama. Semuanya lolos di chain lokal.

## Tes penuh versi sebelumnya

Tes di bawah ini dari 27 Desember, dengan kontrak `0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6` yang isinya empat saham.

Dijalankan lewat aplikasi yang sama dengan yang dipakai pengguna, dengan browser terpisah untuk tiap orang, dan ketiga kado berjalan bersamaan. Enkripsi dan pembacaan angka memakai jaringan Zama asli.

| Langkah | Transaksi | Gas |
| --- | --- | --- |
| Daftar handle penerima | [`0x4c2e3774…`](https://testnet.bscscan.com/tx/0x4c2e377437aacc91f7676341af2745039f220362c7a93e2c6c7ad6c20fb76ba8) | 78.536 |
| Kado 1: bikin, buat @handle | [`0xd1c8df6a…`](https://testnet.bscscan.com/tx/0xd1c8df6a3a101f99ad1335791d695734c8a20c59880e96885f8590e1cc1d1b51) | 735.529 |
| Kado 1: Ani patungan $50 | [`0x694494d7…`](https://testnet.bscscan.com/tx/0x694494d71ebdc62d4f2cd04a088f6bbeef60d38188b9904c9649c60af123e0e5) | 1.135.897 |
| Kado 1: Budi patungan $30 | [`0x537eb9b8…`](https://testnet.bscscan.com/tx/0x537eb9b8d79981b6aa8017ed2fa9a487940ddca5e7145618715fa40a13d992f4) | 1.118.809 |
| Kado 1: Citra patungan $20 | [`0xf3910a94…`](https://testnet.bscscan.com/tx/0xf3910a94114a353d9c88882f557d8aaae69905ea0aeb6b0c7129e2d256085d10) | 1.118.785 |
| Kado 1: dibuka, isinya 0,5 mNVDA | [`0x208aed99…`](https://testnet.bscscan.com/tx/0x208aed991f8ac32fbe0a43c7d5bda517409f07c7b827c3e4d50e599093575238) | 2.447.524 |
| Kado 2: bikin, lewat link | [`0x4e2526d2…`](https://testnet.bscscan.com/tx/0x4e2526d20293b14226e09051bde4584f62afb81b11ebe78fadd913fba8cd6d7c) | 735.565 |
| Kado 2: Ani patungan $25 | [`0x16c657dc…`](https://testnet.bscscan.com/tx/0x16c657dc20536dddce5721d594fcdd589bc58c257a4cd12e77746c43c85aef1d) | 1.135.893 |
| Kado 2: Budi patungan $12,34 | [`0x07e7c796…`](https://testnet.bscscan.com/tx/0x07e7c796ad8f59997e802ec774124dca549c8c5d5a087db96c701c9e7e7d8aa5) | 1.118.785 |
| Kado 2: dibatalkan pembuatnya | [`0x478efc6f…`](https://testnet.bscscan.com/tx/0x478efc6fc181bbfd96d4e9f5a8a88ef088307258718fc4f479c3b494fce59f73) | 28.274 |
| Kado 2: uang dua orang balik | [`0xcd73cb68…`](https://testnet.bscscan.com/tx/0xcd73cb6839edddde1d4045ab8118cfef10f312546d77a98011201b3a440176f2) | 725.187 |
| Kado 3: bikin, batas 15 menit | [`0x5027da55…`](https://testnet.bscscan.com/tx/0x5027da555dd0e2de5ed05e3c782bd1023f411ec2c150c2c709d9d2777c64be2e) | 752.636 |
| Kado 3: Ani patungan $10 | [`0x24b8976f…`](https://testnet.bscscan.com/tx/0x24b8976fabbb360459232b0dd2598f9b031086ebddaeb1fca42f571789bbfa24) | 1.161.310 |
| Kado 3: Citra patungan $5,55 | [`0xa656e4f0…`](https://testnet.bscscan.com/tx/0xa656e4f0e3fe52dad37d17cbb60a7f74a83ef31f77a2ac9252bb676c7278e224) | 1.118.797 |
| Kado 3: uang dua orang balik sendiri setelah batas lewat | [`0xeef961e9…`](https://testnet.bscscan.com/tx/0xeef961e9244398270645e31460f436843f15474192bb1218cdde3587a5ad1a5a) | 725.505 |

Yang dicek setelahnya, dengan membaca angka terenkripsi di browser masing-masing:

- Penerima kado 1 mendapat 0,5 lembar mNVDA, senilai $100. Budi cuma bisa membaca $30 miliknya sendiri.
- Setelah kado 2 dibatalkan, saldo Budi dan Ani kembali $500.
- Setelah kado 3 lewat batas, saldo Citra dan Ani kembali $500. Nggak ada yang menekan tombol refund.

## Temuan di jaringan asli

Percobaan pertama gagal waktu [mendaftar handle](https://testnet.bscscan.com/tx/0x7a9f21399ee995b03ed3692e167d0e684bb6f6b757f203915ecca9840d8645b7). Server mengirim langkah kedua sedikit terlalu cepat, karena perkiraan gas dari node memakai waktu yang lebih maju dari blok yang menerima transaksinya. Sekarang server menunggu sampai blok terakhir cukup tua.

Satu patungan makan waktu sekitar 45 detik, sebagian besar buat bukti enkripsi dan membaca saldo.

## Versi sebelumnya

Versi empat saham ada di `0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6`. Versi pertama masih ada di `0x98443A5BC04517edDcE9535761395F1CD2a3Ad34`, dan keduanya nggak dipakai lagi oleh kode ini.

## Status hosting publik dan yang belum dites

- **Live demo (`https://hushare.web.id`):** sudah aktif (`/api/health` menjawab `200 OK`, login Google dan email Privy menyala, katalog 1.752 saham di 438 rak aktif).
- **Belum dites di testnet versi 28 Desember:** batal, refund, kado ke `@handle`, dan rak selain rak pertama (semua lulus di chain lokal dan di versi 27 Desember).
