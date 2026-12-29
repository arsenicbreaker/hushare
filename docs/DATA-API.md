# Data dan API Hushare

Mengikuti kode MVP per 26 Desember 2026. Kartu dan data pembuka kado ada di blockchain. Server cuma membayar gas dan membatasi pemakaian. Nominal, jenis saham, dan kunci kado nggak pernah dikirim ke server.

## Tabel

```mermaid
erDiagram
  CLAIMS {
    text gift_contract PK
    text gift_id PK
    text recipient
    text tx_hash
  }
  USAGE {
    text kind PK
    text subject PK
    text ip_hash
    timestamptz created_at
  }
  NONCES {
    text address PK
    int nonce
    timestamptz used_at
  }
```

Semua tabel nggak saling terikat. Status kado selalu dibaca dari blockchain.

- **`claims`:** transaksi buka kado yang pertama, supaya penerima yang kehilangan koneksi bisa melihat isinya lagi.
- **`nonces`:** nomor transaksi terakhir dompet server, supaya beberapa server nggak memakai nomor yang sama.
- **`usage`:** catatan saldo demo, pendaftaran handle, buka kado, dan refund. Alamat IP disimpan sebagai hash dan dihapus setelah sehari, saat ada permintaan berikutnya.

Tabel dibuat otomatis saat server pertama kali tersambung ke database.

## Bentuk link

| Link | Isi setelah `#` |
| --- | --- |
| Patungan ke handle: `/g/12` | `for` nama tujuan, `c` rahasia verifikasi |
| Patungan, kado lewat link: `/g/12` | `for` nama penerima |
| Buka kado: `/open/12` | `k`, kunci rahasia kado. Kado ke handle nggak memakainya |
| Bukti: `/proof/12` | Kosong |

Browser nggak mengirim bagian setelah `#` ke server. `c` nggak bisa membuka kado atau kartu.

## API

Semua isi memakai JSON dan maksimal 16.000 byte. Nggak ada sesi login; tiap permintaan yang sensitif dibuktikan dengan tanda tangan.

| Metode dan alamat | Isi | Pembuktian | Hasil |
| --- | --- | --- | --- |
| `POST /api/faucet` | `address` | Batas harian | `ok`, lalu sedikit tBNB dan $500 terenkripsi |
| `POST /api/handle` | `handle, x, y, signature`, dan `newSignature` buat ganti kunci | Tanda tangan kunci handle yang berlaku, dicek kontrak | `hash` |
| `POST /api/claim` | `id, to, signature` | Tanda tangan kunci kado, dicek kontrak. Batas harian | `hash` |
| `POST /api/refund` | `id`, dan `giver` kalau diminta seorang pemberi | Uang selalu ke pemberi. Batas harian | `ok`. Pemberi lain menyusul otomatis kalau jumlahnya maksimal 20 |
| `GET /api/health` | | | `ok` dan status database, blockchain, harga, dan gas. 503 kalau ada yang bermasalah |
| `GET /api/cron/refunds` | | `CRON_SECRET` di header | Me-refund semua kado yang lewat waktu |

## Pemeriksaan server

- Semua transaksi disimulasikan dulu. Yang bakal gagal nggak dikirim.
- Saldo demo buat satu alamat cuma dikirim sekali. Bagian yang sudah sampai dilewati kalau diulang.
- Akun baru ditolak kalau gas dompet server tinggal sedikit, supaya kado lama tetap bisa dibuka dan di-refund.
- Alamat IP diambil dari proxy hosting, bukan dari tulisan pengunjung.
- Saldo demo dan handle dibatasi 5 per alamat IP dan 300 total per hari. Kalau gagal, jatahnya kembali, kecuali sudah ada transaksi yang memakan gas.
- Satu alamat IP maksimal 60 permintaan per menit, termasuk yang gagal.
- Claim yang diulang oleh penerima yang sama mengembalikan transaksi pertama.
- Buka kado dan refund dibatasi 20 per alamat IP dan 300 total per hari, dihitung terpisah. Angka 20 itu 4 kali `DAILY_LIMIT_PER_IP`, karena tamu satu pesta sering berbagi alamat IP.
- Kalau jatah server habis, kontrak tetap menerima buka kado dan refund dari dompet mana pun yang membayar gas sendiri.

## Kesalahan

Bentuknya selalu `{ "error": "..." }` dengan teks yang bisa langsung ditampilkan.

| Status | Kejadian | Teks |
| --- | --- | --- |
| 400 | Isi nggak sah | "Bad request." |
| 409 | Ditolak kontrak | "This gift is no longer open." |
| 409 | Handle sudah dipakai | "That handle is taken." |
| 413 | Isi permintaan melebihi 16.000 byte | "Too large." |
| 429 | Batas harian per alamat IP | "Daily limit reached here. Try again tomorrow." |
| 429 | Batas harian total | "The demo is out of free gas for today." |
| 500 | Kesalahan lain | "Something went wrong on our side. Try again in a moment." |
| 503 | Dompet server belum disetel | "Gas sponsorship is not set up on this server." |

## Penyimpanan di browser

`localStorage` menyimpan kunci dompet, kunci handle, daftar kado, dan kunci kado lewat link yang dibuat di browser itu. Halaman `/app/account` (bersama subrute `/app/account/recovery`, `/app/account/password`, dan `/app/account/key`) membuat kode pemulihan berisi semua data itu, buat dipakai di browser lain. (Rute lama `/account` dialihkan ke `/app/account`.)

Kalau pengguna memasang password, data dan kodenya dienkripsi dengan AES-GCM. Kuncinya dihitung dari password dengan scrypt dan cuma ada di memori. Tanpa password, keduanya terbaca apa adanya. Tanpa kode itu, menghapus data browser berarti menghapus akun, kecuali akunnya dari login Google atau email: kuncinya dihitung ulang dari dompet Privy.

## Kartu di blockchain

Kontrak menyimpan kartu terenkripsi di tiap kado, maksimal 2.600 byte. Isinya JSON `{ design, note }`, diisi sampai 256, 1.024, atau 2.560 byte sebelum dienkripsi supaya panjang catatannya nggak ketahuan.

Beranda penerima memanggil `giftsFrom` per 100 kado dan mencoba kunci handle di tiap kado terbuka. Nomor terakhir yang sudah dicek disimpan di browser, jadi tiap kado cuma dicoba sekali. Handle baru mulai mencari dari nomor kado saat handle itu didaftarkan.
