# Hushare di BSC testnet

Dipasang ulang dan dites 27 Desember 2026, chain ID 97, setelah [audit putaran kedua](CONTRACT-AUDIT.md). Semua saham dan harganya tiruan.

**Alamat di bawah belum memakai rak 1.752 saham.** Kontraknya harus dipasang ulang dulu. Sampai itu selesai, aplikasi dari kode ini bilang belum terpasang di testnet.

## Alamat kontrak

| Kontrak | Alamat | Transaksi deploy |
| --- | --- | --- |
| HushareGift | [`0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6`](https://testnet.bscscan.com/address/0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6) | [`0x453383de…`](https://testnet.bscscan.com/tx/0x453383dedb8a82acf9e3873bf2895be9b2a0f4a470cd8fba0851e75677fc5a68) |
| HandleRegistry | [`0x883639Fe3e59e2da24448e3Ec4FAB93387a291F0`](https://testnet.bscscan.com/address/0x883639Fe3e59e2da24448e3Ec4FAB93387a291F0) | [`0x53ef3aac…`](https://testnet.bscscan.com/tx/0x53ef3aaca80c5a463c9a502033c3141df59da6ea6b108f0a5c6777462e4f6208) |
| Saham rahasia mAAPL | [`0x3e53F46800246073B75f269D56af48287754D94c`](https://testnet.bscscan.com/address/0x3e53F46800246073B75f269D56af48287754D94c) | [`0xb392f173…`](https://testnet.bscscan.com/tx/0xb392f1737b68acfdc67fb13756d92efaac0c9916a509b75bd5234945f396c5d0) |
| Saham rahasia mNVDA | [`0xc4512699491e0e3eac6eBa5FAb6d00B5dB1e6344`](https://testnet.bscscan.com/address/0xc4512699491e0e3eac6eBa5FAb6d00B5dB1e6344) | [`0xba0617e7…`](https://testnet.bscscan.com/tx/0xba0617e788f31302558e61187b34c0f16b5fb1c1c5f540a1eca770e4869c1367) |
| Saham rahasia mTSLA | [`0xa074A0A1301dd8DCdE09A695A27119Dbe7E55BDe`](https://testnet.bscscan.com/address/0xa074A0A1301dd8DCdE09A695A27119Dbe7E55BDe) | [`0x6a8bac32…`](https://testnet.bscscan.com/tx/0x6a8bac32ccdbdcd2b41df9b0d8a47140e1721cb018da36d1cd65295bc42a7821) |
| Saham rahasia mMSFT | [`0x9F8A889c97f220D7A996F63c771F79b6573e8CcA`](https://testnet.bscscan.com/address/0x9F8A889c97f220D7A996F63c771F79b6573e8CcA) | [`0x41c37644…`](https://testnet.bscscan.com/tx/0x41c3764474e60541335f5d7e7b896fc9cf1cc44f1e4a03e1baa6b8c2debac071) |
| cUSDCMock, punya Zama | [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) | |

Pemilik kontrak sekarang dompet deploy, `0x9aE4c18A5b8325F3027226B89dba209c6e10a4bC`. Gas pengguna dibayar dompet terpisah, `0x0Fc268e4E93EB2d03F6E46712610FEFB6a12c61e`.

## Kode sumber

Kode keempat belas kontrak yang dipasang dipublikasikan di Sourcify, dan semuanya cocok persis dengan yang ada di jaringan: [HushareGift](https://repo.sourcify.dev/97/0x9e4b1B785e40D436B94B23998CD171DA78EDdaa6), [HandleRegistry](https://repo.sourcify.dev/97/0x883639Fe3e59e2da24448e3Ec4FAB93387a291F0). BscScan sendiri belum menampilkan kodenya, karena verifikasi di sana butuh kunci API.

## Tes penuh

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

Versi pertama masih ada di `0x98443A5BC04517edDcE9535761395F1CD2a3Ad34`, tapi nggak dipakai lagi.

## Belum dites

- Hosting publik dan login email di testnet.
