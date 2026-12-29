# Tech stack Hushare

Isi dokumen ini mengikuti kode per 29 Desember 2026. Versi persisnya ada di `package-lock.json` di folder utama.

## Kontrak

| Pakai | Versi | Alasan |
| --- | --- | --- |
| Solidity | 0.8.27, EVM cancun | Cocok dengan kontrak Zama dan OpenZeppelin yang dipakai |
| Foundry | | Tes, simulasi, dan skrip deploy dalam satu alat |
| `@fhevm/solidity` | 0.14.9 | Berisi alamat BSC testnet. Tag `latest` di npm (0.13.4) belum |
| `@fhevm/forge` | 0.14.2 | Jaringan Zama tiruan buat tes lokal |
| `@openzeppelin/confidential-contracts` | 0.5.3 | Token rahasia ERC-7984 dan pembungkusnya |
| `@openzeppelin/contracts` | 5.6.1 | Pemeriksaan tanda tangan |

**Jebakan versi:** OpenZeppelin 0.5.3 resminya meminta `@fhevm/solidity` 0.11.1, sedangkan BSC testnet butuh 0.14.9. Kombinasi ini lolos kompilasi dan tes lokal. Bukti akhirnya baru ada setelah transaksi asli.

## Website dan server

| Pakai | Versi minimal | Alasan |
| --- | --- | --- |
| Next.js dan React | 16.5.3 dan 19.3.1 | Halaman dan API dalam satu proyek |
| viem | 2.58.15 | Baca, tanda tangan, dan kirim transaksi |
| `@zama-fhe/sdk` | 3.10.0 | Enkripsi dan baca data dari browser. Punya setelan `bscTestnet` |
| `@noble/curves` | 1.9.8 | Kunci kado sekali pakai |
| Web Crypto (AES-GCM) | Bawaan browser | Enkripsi kartu |
| `postgres` | 3.4.11 | Database saat dipasang di internet |
| `@electric-sql/pglite` | 0.6.4 | Database tertanam buat pengembangan |
| CSS biasa | | Tiga file: `globals.css`, `landing.css`, dan `docs/docs.css`, dengan token dari [DESIGN.md](DESIGN.md) |
| Vitest dan Playwright | 5.1.2 dan 1.66.1 | Tes kunci dan tes alur di Chrome |

Kunci akun dibuat di browser dan dipakai langsung oleh viem. Nggak ada dompet luar.

Login Google dan email pakai Privy (`@privy-io/react-auth` 3.54.0). Dompet embedded dari Privy menandatangani satu pesan tetap, dan kedua kunci akun dihitung dari tanda tangan itu, jadi login yang sama selalu membuka akun yang sama. `@stripe/stripe-js` cuma ada karena Privy butuh paketnya saat build. Tanpa `NEXT_PUBLIC_PRIVY_APP_ID`, tombol login nggak tampil.

## Jaringan

| Nama | Nilai |
| --- | --- |
| Chain | BSC testnet, 97 |
| RPC | `https://bsc-testnet-rpc.publicnode.com` |
| Relayer Zama | `https://relayer.testnet.zama.org` |
| cUSDCMock | `0xbD875FBC6048461f703691793049Da082CeF9e78` |
| USDCMock | `0xF468c93b4F9c5Fc72698d0674B7C5c61ceD124DC` |
| Penjelajah | `https://testnet.bscscan.com` |
| Lokal | Anvil, chain 31337, `http://127.0.0.1:8545` |

Testnet Zama [nggak butuh kunci API](https://docs.zama.org/protocol/sdk/api-references/sdk/network-presets.md). Mainnet [butuh](https://docs.zama.org/protocol/sdk/guides/relayer-api-keys.md).

## Variabel lingkungan

| Nama | Tempat | Rahasia | Isi |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_CHAIN_ID` | Browser dan server | Nggak | `97` atau `31337` |
| `NEXT_PUBLIC_RPC_URL` | Browser dan server | Nggak | Alamat RPC publik |
| `NEXT_PUBLIC_PRIVY_APP_ID` | Browser | Nggak | App ID Privy untuk mengaktifkan login Google dan email (opsional) |
| `RPC_URL` | Server | Tergantung penyedia | RPC khusus server, boleh kosong |
| `SPONSOR_PRIVATE_KEY` | Server | Ya | Dompet tes yang membayar gas |
| `DATABASE_URL` | Server | Ya | Postgres. Wajib di Vercel |
| `DATA_DIR` | Server | Nggak | Folder database bawaan kalau `DATABASE_URL` kosong. Bawaannya `apps/web/.data` |
| `CRON_SECRET` | Server | Ya | Membuka jadwal refund di hosting |
| `DAILY_LIMIT_PER_IP` | Server | Nggak | Bawaannya 5. Buka kado dan refund memakai 4 kalinya |
| `DAILY_LIMIT_TOTAL` | Server | Nggak | Bawaannya 300 per jenis per hari, untuk semua orang bersama |
| `CLIENT_IP_HEADER` | Server | Nggak | Isi `cf-connecting-ip` kalau situsnya di belakang Cloudflare. Tanpa itu, semua pengunjung bisa berbagi satu batas harian |
| `DEPLOYER_PRIVATE_KEY` | Komputer deploy | Ya | Jangan masukkan ke Vercel |
| `BSC_TESTNET_RPC_URL` | Komputer deploy | Nggak | Dipakai Foundry |

Catatan file lingkungan: produksi memakai `apps/web/.env.production.local` (harus ada sebelum `npm run build` karena variabel `NEXT_PUBLIC_*` ikut di-bundle), sedangkan `scripts/local-chain.sh` otomatis menulis `apps/web/.env.local` untuk chain lokal `31337`.

## Susunan repo

```text
apps/web/src/app/                 halaman dan API
apps/web/src/lib/                 akun, enkripsi, aksi blockchain
apps/web/src/server/              database, dompet server, batas pemakaian
apps/web/e2e/                     tes alur di browser
packages/contracts/src/           kontrak
packages/contracts/script/        skrip deploy
packages/contracts/deployments/   alamat kontrak per chain
packages/contracts/test/          tes Foundry
packages/shared/src/              ABI, kunci kado, format kartu, daftar saham
scripts/local-chain.sh            jaringan lokal siap pakai
.github/workflows/ci.yml          tes otomatis di GitHub
docs/                             dokumen ini
```

## Yang nggak dipakai

- **Subgraph:** halaman membaca kontrak langsung.
- **Paymaster ERC-4337:** claim, refund, dan pendaftaran handle dikirim server. Bikin kado, patungan, dan batal memakai tBNB dari saldo demo.
- **Oracle:** harga saham tiruan tetap.
- **Analitik pihak ketiga:** halaman memuat kunci kado.
