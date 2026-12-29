# Mekanisme Hushare

Dokumen ini menjelaskan aturan kontrak dan kripto. Acuannya `packages/contracts/src/HushareGift.sol`, `MockShelves.sol`, dan `packages/shared/src/keys.ts` per 29 Desember 2026. Kontrak sudah [diaudit sendiri](CONTRACT-AUDIT.md), belum oleh pihak luar. Alamatnya di BSC testnet ada di [TESTNET.md](TESTNET.md).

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
| `gift.shelf` | nomor rak (`uint16`), isinya empat saham (`shelfOf(shelf)` mengembalikan daftar token dan harganya) | Ya |
| `pick` | `euint8`, tempat 0 sampai 3 di rak | Nggak. Pembuat boleh baca |
| `ephemeral` | kunci publik sekali pakai | Ya. Kado lewat link memakai kunci acak, jadi nggak bisa dibedakan |
| `card` | kartu terenkripsi | Cuma bentuk acaknya |
| `total` | `euint64` | Nggak. Nggak ada yang diberi izin baca |
| `paidBy(id, giver)` | `euint64` | Nggak. Pemberinya boleh baca |

## Fungsi

| Fungsi | Syarat | Hasil |
| --- | --- | --- |
| `create(key, deadline, ephemeral, card, shelf, pick, proof)` | Batas 10 menit sampai 30 hari, raknya ada | Nomor kado baru. Pilihan di luar rak jadi saham pertama. Kado pertama dari sebuah rak sekalian membuat empat tokennya |
| `confidentialTransferAndCall` di cUSDCMock | Kado masih terbuka | Catatan pemberi dan total bertambah |
| `claim(id, to, sig)` | Terbuka, belum lewat waktu, ada pemberi, tanda tangan cocok | Empat transfer saham dari raknya dan satu transfer dolar ke `to` |
| `cancel(id)` | Pembuat, masih terbuka | Refund terbuka |
| `refund(id, giver)` | Batal atau lewat waktu, belum pernah refund | Dolar kembali ke `giver` |
| `refundMany(id, max)` | Batal atau lewat waktu | `max` pemberi berikutnya di-refund, mulai dari yang patungan duluan. Pakai 5 supaya muat di batas hitungan Zama |

Data dibaca lewat `gifts(id)`, `giftsFrom(first, count)`, `refundsLeft(id)`, dan `paidBy(id, giver)`. Pemilik kontrak punya `pause`, `unpause`, `collectProceeds`, dan `withdrawStock`. Batas haknya ada di [CONTRACT-AUDIT.md](CONTRACT-AUDIT.md#hak-pemilik-kontrak).

Event custom (7): `GiftCreated`, `GiftContributed`, `GiftClaimed`, `GiftCancelled`, `GiftRefunded`, `ProceedsCollected`, `StockWithdrawn`, ditambah 4 event OpenZeppelin (`OwnershipTransferStarted`, `OwnershipTransferred`, `Paused`, `Unpaused`). Nggak ada nominal atau jenis saham di event mana pun. Note penamaan token saham mock: on-chain `MockStock.symbol()` memakai awalan `cm` (misalnya `cmNVDA`), sedangkan antarmuka web dan `@hushare/shared` memakai `m` (misalnya `mNVDA`).

## Patungan dengan batas terenkripsi

Untuk nominal `a`, catatan pemberi `p`, total `T`, dan batas `CAP` sebesar 10.000 × 10⁶:

```text
ok     = a <= CAP - p
masuk  = ok ? a : 0
p      = p + masuk
T      = T + masuk
```

`p` nggak pernah lebih besar dari `CAP`, jadi `CAP - p` aman. Kontrak mengembalikan `ok` ke token dalam keadaan terenkripsi. Kalau `ok` salah, token mengirim balik uangnya sendiri. Dari luar, patungan yang diterima dan ditolak kelihatan sama.

**Kenapa batasnya per pemberi.** Pemberi selalu bisa tahu patungannya diterima atau ditolak. Kalau batasnya memakai `T`, orang luar bisa mengirim nominal sedikit di bawah batas berkali-kali dan menebak `T` dari yang ditolak. Dengan `p`, hasilnya cuma bergantung pada data miliknya sendiri.

Kalau pengirim nggak punya cukup saldo, token memindahkan nol tanpa menggagalkan transaksi. Karena itu aplikasi wajib membaca `paidBy` milik pengguna setelah transaksi.

## Buka kado dan rahasia jenis saham

Satu transaksi Zama cuma muat empat saham. Karena itu 1.752 saham dibagi ke 438 rak berisi empat. **Rak sebuah kado publik, saham yang mana di rak itu rahasia.** Jadi orang luar bisa menebak dengan peluang 1 dari 4, sama seperti waktu sahamnya cuma empat. Tapi sekarang mereka juga tahu empat saham mana yang mungkin.

Untuk tiap saham ke-`i` di rak itu dengan harga `Pᵢ` dolar (6 desimal):

```text
qᵢ = (pick == i) ? T × 10⁶ / Pᵢ : 0
kirim qᵢ ke penerima, untuk semua i
kirim T dolar kalau nggak ada saham yang terkirim, selain itu 0
```

`Pᵢ` dibaca dari feed harga saat kado dibuka. Semua harga di rak itu harus segar, bukan cuma harga saham yang dipilih. Kalau tidak, transaksi yang gagal akan membocorkan isi kado.

Harga yang basi menahan semua kado sebentar. Kalau ada harga yang nggak diperbarui lebih dari 7 hari, sumbernya dianggap mati, dan setiap kado dibayar `T` dolar penuh tanpa saham.

Perkalian memakai 128 bit supaya nggak meluap. Hasil dibulatkan ke bawah, dengan sisa maksimal sepersejuta lembar. Penerima mendapat lima transfer terenkripsi dan cuma satu yang bukan nol.

**Contoh:** Ani $50, Budi $30, Citra $45. Total $125. Kalau isinya mAAPL dengan harga demo $346,74, Maya mendapat 0,360500 lembar.

| Saham | Harga tiruan |
| --- | --- |
| mAAPL | $346,74 |
| mNVDA | $137,96 |
| mTSLA | $385,09 |
| mMSFT | $461,98 |

Itu rak pertama. Daftar lengkap ada di `packages/shared/src/stocks.json`, dan nomor saham nggak pernah berubah. Sekitar 320 saham belum punya harga dari penerbitnya, jadi memakai $100.

## Kunci kado

### Penerima punya handle

Tiap pengguna punya kunci penerima `m` (rahasia) dan `M = m·G` (publik, di registry). `G` adalah titik dasar secp256k1.

1. Browser Ani bikin kunci acak `e` dan menghitung `s = ECDH(e, M)`.
2. Dari `s` dibuat dua rahasia: `c = hash(s, "claim")` dan `k = hash(s, "card")`.
3. Kunci pembuka kado adalah `claimKey = alamat(M + c·G)`.
4. `e·G` dan kartu yang dienkripsi dengan `k` ikut tersimpan di kado, di blockchain. Browser Maya mencoba kuncinya di tiap kado baru, jadi server nggak perlu tahu kado mana miliknya.
5. Maya menghitung `s = ECDH(m, e·G)`, lalu kunci rahasia kado `m + c`.

Ani tahu `c`, tapi nggak tahu `m`, jadi dia nggak bisa membuka kado. Dua kado buat Maya punya `claimKey` yang nggak bisa dihubungkan.

Link patungan membawa `c`. Browser pemberi mengambil `M` dari registry dan mengecek `alamat(M + c·G) == claimKey`. `c` nggak bisa dipakai membuka kado atau kartu.

Pola ini mirip alamat siluman (stealth address). Kodenya ada di `packages/shared/src/keys.ts` dan perlu ditinjau ulang sebelum dipakai buat uang asli.

### Penerima belum punya handle

Browser Ani bikin kunci acak biasa dan menaruhnya di link pembuka. Ani memegang kunci itu, jadi pemberi harus percaya Ani. Kunci kartu diturunkan dari kunci yang sama.

### Kunci penerima dari mana

Di MVP, kunci ini acak, disimpan di browser, dan terpisah dari kunci dompet. Pemiliknya bisa mengganti kunci itu lewat `rotate`, dan kunci lama disimpan buat membuka kado lama. Kode pemulihan di `/account` memindahkannya ke browser lain. Kalau data browser dihapus tanpa kode itu, handle nggak bisa dipakai lagi.

## Tanda tangan buka kado

Kunci kado menandatangani hash dari `(chainId, alamat kontrak, nomor kado, alamat penerima)`. Orang yang menyalin transaksi nggak bisa mengganti alamatnya. Tanda tangan dari kado, kontrak, atau jaringan lain ditolak.

## Pendaftaran handle

Pendaftaran butuh dua langkah, dan server membayar gas keduanya, jadi dompet pengguna nggak muncul:

1. `commit(commitment)` menyimpan hash dari handle, kunci, dan angka acak. Nama handle belum kelihatan.
2. Paling cepat 10 detik dan paling lambat satu jam kemudian, `register(handleHash, x, y, salt, signature)` membuka namanya. Tanda tangannya dari kunci `M` itu sendiri.

Orang yang melihat langkah kedua harus membuat komitmen sendiri dan menunggu 10 detik, jadi dia kalah cepat. Pendaftar pertama menang. `rotate` mengganti kunci dengan tanda tangan kunci lama dan kunci baru, dan tiap tanda tangan cuma berlaku sekali.

## Biaya

Diukur 26 Desember 2026 di salinan privat (fork) BSC testnet, dengan kontrak Zama asli dan bukti enkripsi asli dari relayer. Angka deploy diperbarui 27 Desember. Angka di tabel ini dari sebelum ada rak saham dan belum diukur ulang di jaringan. Angka lain dari sebelum audit kontrak, dan buka kado sekarang sedikit lebih mahal. Perkiraan biaya memakai 0,1 gwei.

| Aksi | Gas | Perkiraan tBNB |
| --- | --- | --- |
| Deploy semua kontrak dan isi stok | 23.969.737 | 0,0024 |
| Bikin kado, kartu 284 byte | 733.293 | 0,000073 |
| Patungan pertama | 1.159.121 | 0,000116 |
| Buka kado 4 saham | 1.841.640 | 0,000184 |
| Batal | 28.207 | 0,000003 |
| Refund 5 pemberi sekaligus | 1.612.481 | 0,000161 |

HCU adalah satuan biaya hitung Zama. Batas bawaannya [20 juta per transaksi](https://docs.zama.org/protocol/solidity-guides/fhe-computation-costs/hcu.md).

Membaca angka terenkripsi belum bisa dites di fork, karena jaringan kunci Zama cuma melihat blockchain yang asli.

## Yang harus selalu benar

1. Uang satu pemberi cuma bisa pergi ke dua tempat: jadi isi kado, atau balik ke dia.
2. Satu kado nggak bisa dibuka dan di-refund sekaligus.
3. Jumlah semua `paid` sama dengan `total` selama kado terbuka.
4. Diterima atau ditolaknya patungan cuma bergantung pada catatan pemberi itu sendiri.
5. Pemilik kontrak nggak bisa memindahkan uang kado yang belum dibuka, dan nggak bisa menahan buka kado, batal, atau refund.

## Batas model ini

Stok saham tiruan diisi waktu raknya pertama dipakai. Kalau stok kurang, penerima mendapat dolar penuh. Dolar dari kado yang sudah dibuka ditarik pemilik kontrak, misalnya buat membeli stok baru. Di testnet, harga dan sahamnya tiruan.
