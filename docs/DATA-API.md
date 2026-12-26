# Data dan API Hushare

Mengikuti kode MVP per 26 Desember 2026. Server cuma menyimpan data yang dibutuhkan buat mengantar kado dan membatasi pemakaian. Nominal, jenis saham, dan kunci kado nggak pernah dikirim ke server.

## Tabel

```mermaid
erDiagram
  CARDS {
    text gift_contract PK
    text gift_id PK
    text card
    text handle
    text ephemeral
    timestamptz created_at
  }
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
```

Ketiga tabel nggak saling terikat. Status kado selalu dibaca dari blockchain.

- **`cards`:** kartu terenkripsi. `handle` dan `ephemeral` cuma terisi buat kado ke handle, dan tabel ini juga berfungsi sebagai kotak masuk.
- **`claims`:** transaksi buka kado yang pertama, supaya penerima yang kehilangan koneksi bisa melihat isinya lagi.
- **`usage`:** catatan saldo demo, pendaftaran handle, buka kado, dan refund. Alamat IP disimpan sebagai hash.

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

Semua isi memakai JSON dan maksimal 16.000 karakter. Nggak ada sesi login; tiap permintaan yang sensitif dibuktikan dengan tanda tangan.

| Metode dan alamat | Isi | Pembuktian | Hasil |
| --- | --- | --- | --- |
| `POST /api/faucet` | `address` | Batas harian | Sedikit tBNB dan $500 terenkripsi |
| `POST /api/handle` | `handle, x, y, signature` | Tanda tangan kunci handle, dicek kontrak | `hash` |
| `POST /api/card` | `id, card, handle, ephemeral, signature` | Tanda tangan pembuat kado | `ok` |
| `GET /api/card?id=12` | | Nggak ada, isinya terenkripsi | `card` |
| `POST /api/inbox` | `handle, issuedAt, signature` | Tanda tangan kunci handle, berlaku 5 menit | Maksimal 100 kado terbaru |
| `POST /api/claim` | `id, to, signature` | Tanda tangan kunci kado, dicek kontrak. Batas harian | `hash` |
| `POST /api/refund` | `id, giver` | Uang selalu ke pemberi. Batas harian | `hash` |

## Pemeriksaan server

- Semua transaksi disimulasikan dulu. Yang bakal gagal nggak dikirim.
- Kartu cuma bisa ditambah pembuat kado, satu kali. Isi yang dienkripsi berupa JSON `{ design, note }`.
- Saldo demo dan handle dibatasi 5 per alamat IP dan 300 total per hari. Kalau transaksinya gagal, jatahnya kembali.
- Claim yang diulang oleh penerima yang sama mengembalikan transaksi pertama.
- Buka kado dan refund dibatasi 20 per alamat IP dan 300 total per hari, dihitung terpisah. Angka 20 itu 4 kali `DAILY_LIMIT_PER_IP`, karena tamu satu pesta sering berbagi alamat IP.
- Kalau jatah server habis, kontrak tetap menerima buka kado dan refund dari dompet mana pun yang membayar gas sendiri.

## Kesalahan

Bentuknya selalu `{ "error": "..." }` dengan teks yang bisa langsung ditampilkan.

| Status | Kejadian | Teks |
| --- | --- | --- |
| 400 | Isi nggak sah | "Bad request." |
| 403 | Bukan pembuat atau bukan pemilik kotak masuk | "Only the creator can add the card." |
| 409 | Ditolak kontrak | "This gift is no longer open." |
| 409 | Handle sudah dipakai | "That handle is taken." |
| 429 | Batas harian per alamat IP | "Daily limit reached here. Try again tomorrow." |
| 429 | Batas harian total | "The demo is out of free gas for today." |
| 500 | Kesalahan lain | "Something went wrong on our side. Try again in a moment." |
| 503 | Dompet server belum disetel | "Gas sponsorship is not set up on this server." |

## Penyimpanan di browser

`localStorage` menyimpan kunci dompet, kunci handle, daftar kado, dan kunci kado lewat link yang dibuat di browser itu. Semuanya belum dienkripsi. Menghapus data browser berarti menghapus akun.
