# Hushare di BSC testnet

Dipasang dan dites 27 Desember 2026, chain ID 97. Semua saham dan harganya tiruan.

## Alamat kontrak

| Kontrak | Alamat | Transaksi deploy |
| --- | --- | --- |
| HushareGift | [`0x98443A5BC04517edDcE9535761395F1CD2a3Ad34`](https://testnet.bscscan.com/address/0x98443A5BC04517edDcE9535761395F1CD2a3Ad34) | [`0x17e9c9fd…`](https://testnet.bscscan.com/tx/0x17e9c9fdef797574a0a981c43dbe5f625f77450e2cd25aa59a935abffd482cad) |
| HandleRegistry | [`0x838ec2facC5658eC372855fD7fcAC1FF2Bb149a7`](https://testnet.bscscan.com/address/0x838ec2facC5658eC372855fD7fcAC1FF2Bb149a7) | [`0x0ff21c74…`](https://testnet.bscscan.com/tx/0x0ff21c744afff4ab91029a49d3dcccf8dab13ee0eaa0b7d1be5c12f48b0f10ca) |
| Saham rahasia mAAPL | [`0x1dfd0fbC6D177FaC009f6512afE30615c946f8fA`](https://testnet.bscscan.com/address/0x1dfd0fbC6D177FaC009f6512afE30615c946f8fA) | [`0x54b86b75…`](https://testnet.bscscan.com/tx/0x54b86b756ca5c048bade17ff03674e488575a46a6604f7c4c0aea0df8a68b601) |
| Saham rahasia mNVDA | [`0xC0952Cc3d1ec1F42cF4eeb6C6659A34176c22DDd`](https://testnet.bscscan.com/address/0xC0952Cc3d1ec1F42cF4eeb6C6659A34176c22DDd) | [`0x3df51478…`](https://testnet.bscscan.com/tx/0x3df514782875160a0391f9520df73bcd21efe3701bd4fa551f0508a79e8b1b48) |
| Saham rahasia mTSLA | [`0xbc7Df44a4C861746104f6CfA90bfe926201737A8`](https://testnet.bscscan.com/address/0xbc7Df44a4C861746104f6CfA90bfe926201737A8) | [`0xef06f7c0…`](https://testnet.bscscan.com/tx/0xef06f7c052febf070936ae856bd5d2f600370e170065018b09ea37e7a5fa070f) |
| Saham rahasia mMSFT | [`0x3987e07A576A95C9ab0AD3386061C187a84e28e6`](https://testnet.bscscan.com/address/0x3987e07A576A95C9ab0AD3386061C187a84e28e6) | [`0x45de686f…`](https://testnet.bscscan.com/tx/0x45de686faecbed3988c85a836f437ce73b1879cf372807ef61f82a8b7206e020) |
| cUSDCMock, punya Zama | [`0xbD875FBC6048461f703691793049Da082CeF9e78`](https://testnet.bscscan.com/address/0xbD875FBC6048461f703691793049Da082CeF9e78) | |

Pemilik kontrak sekarang dompet deploy, `0x9aE4c18A5b8325F3027226B89dba209c6e10a4bC`. Gas pengguna dibayar dompet terpisah, `0x0Fc268e4E93EB2d03F6E46712610FEFB6a12c61e`.

## Kode sumber

Kode keempat belas kontrak yang dipasang dipublikasikan di Sourcify, dan semuanya cocok persis dengan yang ada di jaringan: [HushareGift](https://repo.sourcify.dev/97/0x98443A5BC04517edDcE9535761395F1CD2a3Ad34), [HandleRegistry](https://repo.sourcify.dev/97/0x838ec2facC5658eC372855fD7fcAC1FF2Bb149a7). BscScan sendiri belum menampilkan kodenya, karena verifikasi di sana butuh kunci API.

## Tes penuh

Dijalankan lewat aplikasi yang sama dengan yang dipakai pengguna, dengan empat browser terpisah. Enkripsi dan pembacaan angka memakai jaringan Zama asli.

| Langkah | Transaksi | Gas |
| --- | --- | --- |
| Daftar handle penerima | [`0x34e50f6f…`](https://testnet.bscscan.com/tx/0x34e50f6f8dec7f11ac12f04afe7f87cdcab562a4139e7e7e728c4c815cba98b5) | 78.548 |
| Kado 1: bikin, buat @handle | [`0xc3eccfaf…`](https://testnet.bscscan.com/tx/0xc3eccfafc551ab570ff5703058f12a99f228c6b98268d8b17ced6ead2b5abd62) | 752.622 |
| Kado 1: Ani patungan $50 | [`0x4309adcf…`](https://testnet.bscscan.com/tx/0x4309adcf73088a9820a4068205f8c4fd3659eda412d2c3d2d4ef2122269dd19d) | 1.161.310 |
| Kado 1: Budi patungan $30 | [`0x576830ba…`](https://testnet.bscscan.com/tx/0x576830ba97837f44411d37b87143e2845c12618e55c89d625d26531079a68a8b) | 1.118.821 |
| Kado 1: Citra patungan $20 | [`0x23162c8e…`](https://testnet.bscscan.com/tx/0x23162c8efa161e042e08b3c46b1ff8923638982bc614233dfb2e851c382587e7) | 1.118.821 |
| Kado 1: dibuka, isinya 0,5 mNVDA | [`0x24de3f58…`](https://testnet.bscscan.com/tx/0x24de3f58b7309dc1f5a63d4d1d67883c153739795f491cab436c48f1226bd98f) | 2.441.818 |
| Kado 2: bikin, lewat link | [`0x87c55d94…`](https://testnet.bscscan.com/tx/0x87c55d94f5aa9ee99564de553d39cee1a62e32a0fee590955b81ab03f9baa9ca) | 735.539 |
| Kado 2: Ani patungan $25 | [`0x73722014…`](https://testnet.bscscan.com/tx/0x73722014b74b56e5e576152bef148da1bc8ee5ed15cb29f75fe3443cd2f55a85) | 1.135.921 |
| Kado 2: Budi patungan $12,34 | [`0x3887dff8…`](https://testnet.bscscan.com/tx/0x3887dff8e1ba60d704e4c5fc16c57e91d3956f1d80489bb72f2767654b7116fb) | 1.118.809 |
| Kado 2: dibatalkan pembuatnya | [`0xeea76087…`](https://testnet.bscscan.com/tx/0xeea76087df37d3315ba8187e01be3965b1e456f1b1dd625b9435223f65cdc961) | 28.274 |
| Kado 2: uang dua orang balik | [`0x3a81499e…`](https://testnet.bscscan.com/tx/0x3a81499eba79a6e5d83b4ccde3609ff6802f99ec73fef543c2eb733223185ffc) | 698.413 |
| Kado 3: bikin, batas 15 menit | [`0xd0252d9c…`](https://testnet.bscscan.com/tx/0xd0252d9c01f2fea6b274ca6fe5aab0881ddc780708f9fae64004852282314c42) | 735.551 |
| Kado 3: Ani patungan $10 | [`0x666d0b49…`](https://testnet.bscscan.com/tx/0x666d0b4968ec5e604f53ebc18ee4419f784d0656997c0675e840328ebf1f4845) | 1.135.921 |
| Kado 3: Citra patungan $5,55 | [`0x104306f0…`](https://testnet.bscscan.com/tx/0x104306f0724c63b365884e3bdc42f05c918254b740acf0c633350747275b728b) | 1.118.809 |
| Kado 3: uang dua orang balik sendiri setelah batas lewat | [`0x8975ffd8…`](https://testnet.bscscan.com/tx/0x8975ffd85446f046675d62dbc7676741fceb6bdcd378056880ddb443e6be38ec) | 698.731 |

Yang dicek setelahnya, dengan membaca angka terenkripsi di browser masing-masing:

- Penerima kado 1 mendapat 0,5 lembar mNVDA, senilai $100. Budi cuma bisa membaca $30 miliknya sendiri.
- Setelah kado 2 dibatalkan, saldo Budi $470 dan Ani $450, persis sebelum kado itu.
- Setelah kado 3 lewat batas, saldo Citra $480 dan Ani $450. Nggak ada yang menekan tombol refund.

## Temuan di jaringan asli

Percobaan pertama gagal waktu [mendaftar handle](https://testnet.bscscan.com/tx/0x7a9f21399ee995b03ed3692e167d0e684bb6f6b757f203915ecca9840d8645b7). Server mengirim langkah kedua sedikit terlalu cepat, karena perkiraan gas dari node memakai waktu yang lebih maju dari blok yang menerima transaksinya. Sekarang server menunggu sampai blok terakhir cukup tua.

Satu patungan makan waktu sekitar 45 detik, sebagian besar buat bukti enkripsi dan membaca saldo.

## Belum dites

- Hosting publik dan login email di testnet.
