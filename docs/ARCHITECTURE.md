# Arsitektur Hushare

Hushare punya empat bagian: browser, server kecil, kontrak di BSC testnet, dan layanan Zama. Rahasia dibuat dan dibuka di browser. Server nggak pernah menerima nominal atau kunci kado.

## Gambaran besar

```mermaid
flowchart TB
  subgraph B[Browser]
    UI[Halaman Next.js]
    KEY[Modul kunci kado]
    SDK[Zama SDK]
    WAL[Akun di browser]
  end
  subgraph S[Server Vercel]
    API[API]
    HOT[Dompet server]
    DB[(Postgres)]
  end
  subgraph C[BSC testnet, chain 97]
    REG[HandleRegistry]
    GIFT[HushareGift]
    USD[cUSDCMock]
    STK[1.752 saham tiruan ERC-7984, di rak isi empat]
  end
  subgraph Z[Zama testnet]
    REL[Relayer]
    COP[Coprocessor]
    KMS[Jaringan kunci]
  end
  UI --> KEY
  UI --> SDK
  UI --> WAL
  KEY -->|izin buka| API
  KEY -->|kartu tersegel| GIFT
  API --> DB
  API --> HOT
  HOT -->|claim, refund| GIFT
  HOT -->|daftar handle| REG
  HOT -->|bungkus $500| USD
  WAL -->|bikin, batal| GIFT
  WAL -->|patungan| USD
  USD <--> GIFT
  GIFT --> STK
  SDK <-->|enkripsi, baca| REL
  GIFT -.->|hitungan terenkripsi| COP
  REL --- KMS
```

## Tugas tiap bagian

| Bagian | Tugas | Kalau mati |
| --- | --- | --- |
| Halaman Next.js | Tampilan dan alur | Kontrak tetap bisa dipanggil langsung |
| Modul kunci kado | Bikin, cek, dan hitung kunci sekali pakai; enkripsi kartu | Kado nggak bisa dibuka dari perangkat itu |
| Zama SDK | Enkripsi input dan baca data milik pengguna | Uang aman, tapi angka nggak bisa dibaca sementara |
| Akun di browser | Kunci dompet dan kunci handle, disimpan di `localStorage`, terenkripsi kalau ada password | Akun hilang kalau data browser dihapus tanpa kode pemulihan |
| Privy | Login Google, login email, dan dompet embedded yang jadi asal kunci akun | Orang nggak bisa login. Akun yang sudah terbuka, password, dan kode pemulihan tetap jalan |
| API | Saldo demo dan bayar gas | Kado tetap ada di blockchain; buka dan refund bisa dipanggil langsung di kontrak |
| HandleRegistry | Kunci publik tiap handle | Ikut hidup selama BSC testnet hidup |
| HushareGift | Pegang uang, aturan kado, bagi saham | Ikut hidup selama BSC testnet hidup |

## Batas kepercayaan

```mermaid
flowchart LR
  A[Browser pengguna<br/>tahu nominal dan kunci] -->|data terenkripsi| B[BSC testnet<br/>tahu alamat dan waktu]
  A -->|tanda tangan buka kado| C[Server<br/>tahu alamat dompet dan alamat IP]
  A -->|permintaan bertanda tangan| D[Jaringan kunci Zama<br/>buka cuma kalau diizinkan]
```

- **Dipercaya buat menjaga uang:** kontrak Hushare, cUSDCMock, dan Zama.
- **Dipercaya buat menjaga rahasia:** jaringan kunci Zama dan kode website.
- **Dipercaya cuma buat kelancaran:** server dan database.

## Keputusan penting

| Keputusan | Alasan | Yang dikorbankan |
| --- | --- | --- |
| Uang tetap dolar sampai dibuka | Refund persis, tanpa pembagian terenkripsi | Harga saham mengikuti hari buka |
| Kirim empat saham dari rak kado sekaligus | Jenis saham nggak kelihatan | Gas buka kado sekitar empat kali transfer |
| Kunci sekali pakai buat @handle | Pembuat nggak bisa mencuri, penerima nggak terlihat sebelum buka | Penerima harus daftar dulu |
| Kunci handle di blockchain | Server nggak bisa menggantinya | Handle nggak bisa dipulihkan kalau kuncinya hilang |
| Kartu dan data pembuka di blockchain | Kado selamat walau server hilang, dan server nggak tahu kado siapa buat siapa | Bikin kado jadi sekitar 730 ribu gas |
| Batas per pemberi, bukan per kado | Batas per kado bisa dipakai menebak total | Total kado nggak dibatasi |
| Hak pemilik kontrak dibatasi | Bisa menjeda uang masuk dan menarik hasil kado yang sudah dibuka, nggak bisa menyentuh uang kado lain | Salah token atau feed berarti deploy ulang |
| Gas buka dan refund dari server | Penerima nggak butuh tBNB | Dompet server harus diisi dan dijaga |

## Lingkungan

| Nama | Kontrak | Zama | Data |
| --- | --- | --- | --- |
| Lokal | Anvil, chain 31337 | Tiruan dari `@fhevm/forge` | PGlite di folder `.data` |
| Demo | BSC testnet, chain 97 | Testnet | Postgres |

Skrip deploy menulis alamat ke `packages/contracts/deployments/<chain>.json`. Website dan server membaca file yang sama.

## Yang perlu dipantau

Belum ada di MVP. Mulai dari saldo dompet server, jumlah klaim gagal, dan status relayer Zama. Log nggak boleh memuat nominal.
