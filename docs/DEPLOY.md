# Pasang di server

Buat yang memasang `apps/web` di server sendiri, seperti hushare.web.id. Jalankan dari akar repo, pakai branch `main`.

## 1. Isi `apps/web/.env.production.local`

File ini harus ada di `apps/web`, bukan di akar repo, dan harus sudah terisi **sebelum build**. Git mengabaikannya. Kalau hosting punya halaman variabel sendiri, pastikan nilainya juga tersedia saat build, bukan cuma saat server jalan.

| Nama | Isi |
| --- | --- |
| `NEXT_PUBLIC_CHAIN_ID` | `97` |
| `NEXT_PUBLIC_RPC_URL` | `https://bsc-testnet-rpc.publicnode.com` |
| `NEXT_PUBLIC_PRIVY_APP_ID` | App ID dari [dashboard Privy](https://dashboard.privy.io). App Secret nggak dipakai, jangan dimasukkan |
| `SPONSOR_PRIVATE_KEY` | Kunci dompet tes yang membayar gas |
| `CLIENT_IP_HEADER` | `cf-connecting-ip` kalau situsnya di belakang Cloudflare |

Isi lainnya ada di [TECH-STACK.md](TECH-STACK.md).

## 2. Izinkan alamat situs di Privy

Di dashboard Privy, buka app Hushare, lalu tambahkan `https://hushare.web.id` ke allowed origins. Pastikan Google dan email menyala di metode login, lalu simpan.

## 3. Build ulang, lalu nyalakan ulang

```bash
git pull
npm ci
rm -rf apps/web/.next
npm run build
npm start
```

`NEXT_PUBLIC_*` ditulis ke dalam file situs saat build. Mengganti nilainya lalu cuma menyalakan ulang server nggak mengubah apa-apa. Kalau App ID belum terbaca, build menampilkan peringatan "Google and email login is OFF".

## 4. Cek

- `curl -sI https://hushare.web.id | grep -o "frame-src [^;]*"` harus menampilkan `https://auth.privy.io`. Kalau isinya `'none'`, App ID belum ikut saat build.
- `/app/login` menampilkan "Continue with Google". Kalau tertulis "Login is turned off", ulangi langkah 1 dan 3.
- Kalau tombolnya ada tapi loginnya gagal, periksa langkah 2.
- Dompet sponsor harus berisi lebih dari 0,02 tBNB. Di bawah itu, aplikasi menolak akun baru.
- Matikan Web Analytics di Cloudflare. Skripnya diblokir aturan keamanan situs dan cuma bikin error di konsol.
