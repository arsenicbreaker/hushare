# Mekanisme Hushare

Dokumen ini menjelaskan aturan kontrak dan kripto. Acuannya `packages/contracts/src/HushareGift.sol` dan `packages/shared/src/keys.ts` per 26 Desember 2026. Kontrak belum diaudit dan belum di-deploy.

## Umur sebuah kado

```mermaid
stateDiagram-v2
  [*] --> Open: create
  Open --> Open: patungan
  Open --> Claimed: claim sebelum batas
  Open --> Cancelled: cancel oleh pembuat
  Open --> Expired: batas waktu lewat
  Cancelled --> Refunded: refund tiap pemberi
  Expired --> Refunded: refund tiap pemberi
  Claimed --> [*]
  Refunded --> [*]
```

`Expired` dan `Refunded` bukan status yang disimpan. Yang pertama dihitung dari waktu, yang kedua dari catatan tiap pemberi yang sudah kosong.

## Data kado

| Data | Tipe | Terbaca publik |
| --- | --- | --- |
| `creator` | address | Ya |
| `claimKey` | address sekali pakai | Ya, tapi nggak menunjuk siapa pun |
| `deadline`, `status`, `givers` | angka biasa | Ya |
| `pick` | `euint8` | Nggak. Pembuat boleh baca |
| `total` | `euint64` | Nggak. Nggak ada yang diberi izin baca |
| `paidBy(id, giver)` | `euint64` | Nggak. Pemberinya boleh baca |

## Fungsi

| Fungsi | Syarat | Hasil |
| --- | --- | --- |
| `create(key, deadline, pick, proof)` | Batas 10 menit sampai 30 hari | Nomor kado baru. Pilihan di luar daftar jadi saham pertama |
| `confidentialTransferAndCall` di cUSDCMock | Kado masih terbuka | Catatan pemberi dan total bertambah |
| `claim(id, to, sig)` | Terbuka, belum lewat waktu, ada pemberi, tanda tangan cocok | Empat transfer saham ke `to` |
| `cancel(id)` | Pembuat, masih terbuka | Refund terbuka |
| `refund(id, giver)` | Batal atau lewat waktu, belum pernah refund | Dolar kembali ke `giver` |

Data dibaca lewat `gifts(id)` dan `paidBy(id, giver)`. Event: `GiftCreated`, `GiftContributed`, `GiftClaimed`, `GiftCancelled`, `GiftRefunded`. Nggak ada nominal atau jenis saham di event mana pun.

## Patungan dengan batas terenkripsi

Untuk nominal `a`, total sekarang `T`, dan batas `CAP` sebesar 10.000 × 10⁶:

```text
ok     = a <= CAP - T
masuk  = ok ? a : 0
T      = T + masuk
paid   = paid + masuk
```

`T` nggak pernah lebih besar dari `CAP`, jadi `CAP - T` aman. Kontrak mengembalikan `ok` ke token dalam keadaan terenkripsi. Kalau `ok` salah, token mengirim balik uangnya sendiri. Dari luar, patungan yang diterima dan ditolak kelihatan sama.

Kalau pengirim nggak punya cukup saldo, token memindahkan nol tanpa menggagalkan transaksi. Karena itu aplikasi wajib membaca `paidBy` milik pengguna setelah transaksi.

## Buka kado dan rahasia jenis saham

Untuk tiap saham ke-`i` dengan harga `Pᵢ` dolar (6 desimal):

```text
qᵢ = (pick == i) ? T × 10⁶ / Pᵢ : 0
kirim qᵢ ke penerima, untuk semua i
```

Perkalian memakai 128 bit supaya nggak meluap. Hasil dibulatkan ke bawah, dengan sisa maksimal sepersejuta lembar. Penerima mendapat empat saldo terenkripsi dan cuma satu yang bukan nol.

**Contoh:** Ani $50, Budi $30, Citra $45. Total $125. Kalau isinya mAAPL dengan harga tiruan $250, Maya mendapat 0,5 lembar.

| Saham | Harga tiruan |
| --- | --- |
| mAAPL | $250 |
| mNVDA | $200 |
| mTSLA | $400 |
| mMSFT | $500 |

## Kunci kado

### Penerima punya handle

Tiap pengguna punya kunci penerima `m` (rahasia) dan `M = m·G` (publik, di registry). `G` adalah titik dasar secp256k1.

1. Browser Ani bikin kunci acak `e` dan menghitung `s = ECDH(e, M)`.
2. Dari `s` dibuat dua rahasia: `c = hash(s, "claim")` dan `k = hash(s, "card")`.
3. Kunci pembuka kado adalah `claimKey = alamat(M + c·G)`.
4. Ani menyimpan `e·G` dan kartu yang dienkripsi dengan `k` di kotak masuk Maya.
5. Maya menghitung `s = ECDH(m, e·G)`, lalu kunci rahasia kado `m + c`.

Ani tahu `c`, tapi nggak tahu `m`, jadi dia nggak bisa membuka kado. Dua kado buat Maya punya `claimKey` yang nggak bisa dihubungkan.

Link patungan membawa `c`. Browser pemberi mengambil `M` dari registry dan mengecek `alamat(M + c·G) == claimKey`. `c` nggak bisa dipakai membuka kado atau kartu.

Pola ini mirip alamat siluman (stealth address). Kodenya ada di `packages/shared/src/keys.ts` dan perlu ditinjau ulang sebelum dipakai buat uang asli.

### Penerima belum punya handle

Browser Ani bikin kunci acak biasa dan menaruhnya di link pembuka. Ani memegang kunci itu, jadi pemberi harus percaya Ani. Kunci kartu diturunkan dari kunci yang sama.

### Kunci penerima dari mana

Di MVP, kunci ini acak, disimpan di browser, dan terpisah dari kunci dompet. Kalau data browser dihapus, handle itu nggak bisa dipakai lagi. Sebelum login email dibuat, tentukan cara memulihkan kunci ini di perangkat lain.

## Tanda tangan buka kado

Kunci kado menandatangani hash dari `(chainId, alamat kontrak, nomor kado, alamat penerima)`. Orang yang menyalin transaksi nggak bisa mengganti alamatnya. Tanda tangan dari kado, kontrak, atau jaringan lain ditolak.

## Pendaftaran handle

`register(handleHash, x, y, signature)` menerima tanda tangan dari kunci `M` itu sendiri. Pendaftar pertama menang. Server membayar gas, jadi dompet pengguna nggak muncul. Yang memantau antrean transaksi bisa mendahului nama yang bagus; ini diterima buat testnet.

## Biaya

Diukur 26 Desember 2026 di prototipe v3, yang aturannya sama dengan kontrak MVP. Harga gas BSC testnet waktu itu 0,1 gwei.

| Aksi | Gas | HCU | Perkiraan tBNB |
| --- | --- | --- | --- |
| Patungan | 857.451 | 2,1 juta | 0,000086 |
| Buka kado 4 saham, tes lokal | 1.486.939 | 8,4 juta | 0,000149 |
| Buka kado 4 saham, simulasi testnet | 1.563.470 | Nggak diukur | 0,000156 |
| Refund satu pemberi | 322.720 | Nggak diukur | 0,000032 |

HCU adalah satuan biaya hitung Zama. Batas bawaannya [20 juta per transaksi](https://docs.zama.org/protocol/solidity-guides/fhe-computation-costs/hcu.md).

Simulasi testnet memanggil kontrak Zama yang asli di chain 97 tanpa mengirim transaksi.

## Yang harus selalu benar

1. Uang satu pemberi cuma bisa pergi ke dua tempat: jadi isi kado, atau balik ke dia.
2. Satu kado nggak bisa dibuka dan di-refund sekaligus.
3. Jumlah semua `paid` sama dengan `total` selama kado terbuka.
4. `total` nggak pernah melewati batas.
5. Nggak ada fungsi admin yang memindahkan uang.

## Batas model ini

Stok saham tiruan diisi di awal, satu miliar lembar per saham. Kalau stok kurang, token mengirim nol diam-diam dan kado dianggap terbuka. Versi asli harus mencatat kekurangan dan mengizinkan penerima menagihnya lagi. Dolar dari kado yang sudah dibuka tetap di kontrak karena belum ada penjual saham sungguhan.
