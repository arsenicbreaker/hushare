# Keamanan dan privasi Hushare

Kontrak baru [diaudit sendiri](CONTRACT-AUDIT.md), belum oleh pihak luar, dan cuma boleh dipakai dengan token tiruan di testnet.

## Yang dijanjikan

Nominal tiap pemberi, total, dan jenis saham nggak bisa dibaca publik dari blockchain. Hushare **nggak** menjanjikan anonimitas.

## Siapa tahu apa

| Data | Publik | Pembuat | Pemberi lain | Penerima | Server |
| --- | --- | --- | --- | --- | --- |
| Alamat pemberi dan waktu | Ya | Ya | Ya | Ya | Ya |
| Nominal seorang pemberi | Nggak | Nggak | Nggak | Nggak | Nggak |
| Total | Nggak | Nggak | Nggak | Bisa dihitung setelah buka | Nggak |
| Jenis saham | Nggak | Ya | Nggak | Setelah buka | Nggak |
| Kartu | Nggak | Ya | Nggak | Ya | Nggak |
| Handle penerima sebelum buka | Nggak | Ya | Ya | Ya | Nggak |
| Alamat dompet yang membuka | Ya | Ya | Ya | Ya | Ya |
| Jumlah saat wrap dan unwrap | Ya | Ya | Ya | Ya | Ya |

Baris "nggak" buat server berlaku selama server menyajikan kode yang jujur.

## Yang tetap bocor

- **Waktu dan alamat.** Orang bisa menghubungkan transaksi yang berdekatan.
- **Kelompok kecil.** Kalau total diketahui, dua pemberi bisa menghitung nominal satu sama lain.
- **Wrap lalu langsung patungan.** Jumlah wrap terlihat dan bisa dicocokkan. Saldo demo dibuat seragam $500 karena ini.
- **Unwrap.** Jenis dan jumlah saham yang dikeluarkan jadi publik.
- **Jumlah pilihan.** Rak sebuah kado publik, jadi semua orang tahu empat saham mana yang mungkin ada di dalamnya. Yang mana dari empat itu tetap rahasia.

## Ancaman

| Ancaman | Penahan | Sisa risiko |
| --- | --- | --- |
| Pembuat mengambil isi kado | Kunci sekali pakai buat @handle. Pemberi kado lewat link harus menyetujui risikonya | Masih bisa di kado lewat link |
| Orang menyalin transaksi buka kado | Tanda tangan mengikat alamat penerima | Nggak ada yang diketahui |
| Server mengganti kunci handle | Registry di blockchain | Kode website yang diubah |
| Kado palsu ditukar di halaman | Pemberi mencocokkan kunci dengan registry | Handle mirip, misalnya `maya_` |
| Stok saham dikuras | Batas per pemberi dan stok satu miliar lembar | Butuh puluhan juta transaksi |
| Orang luar menebak total | Batas dihitung dari catatan pemberi sendiri | Nggak ada yang diketahui |
| Panjang catatan ketahuan dari kartu | Kartu diisi sampai ukuran tetap | Cuma kelihatan salah satu dari tiga ukuran |
| Nominal raksasa merusak hitungan | Perbandingan dengan sisa batas | Nggak ada yang diketahui |
| Saldo demo dikuras bot | 5 per alamat IP dan 300 total per hari | Banyak alamat IP |
| Gas server dihabiskan lewat claim dan refund | Simulasi dulu, lalu 20 per alamat IP dan 300 total per hari | Banyak alamat IP bisa menghabiskan jatah gratis hari itu |
| Data browser dihapus | Kode pemulihan di `/account` | Orang yang nggak menyimpan kodenya |
| Data browser atau kode pemulihan dicuri | Password dan ganti kunci handle | Pengguna yang nggak memasang password, atau password yang gampang ditebak |
| Email atau akun Google pengguna diambil alih, atau Privy disusupi | Sesi Privy langsung ditutup setelah akun terbuka, dan login diulang dari awal tiap kali | Siapa pun yang menguasai login itu bisa membuka akunnya. Password di browser nggak mencegahnya |
| Privy tahu siapa yang memakai Hushare | Privy baru dimuat setelah orang memilih login | Privy tahu email dan alamat dompet embedded. Alamat dompet Hushare nggak dikirim ke sana |
| Handle didahului orang lain | Daftar dua langkah | Orang bisa mendaftarkan nama orang lain lebih dulu |
| Dompet server dicuri | Isinya sedikit, cuma tBNB dan token tiruan | Layanan gas berhenti |
| Pencurian kunci lewat skrip jahat | Sedikit paket, nggak ada analitik, dan Content Security Policy membatasi tujuan koneksi | Paket npm yang disusupi |
| Layanan Zama mati | Uang tetap di kontrak | Angka nggak bisa dibaca, patungan berhenti |

## Aturan buat kode

1. Jangan pernah mencatat isi link setelah `#`, kunci, atau data yang sudah dibuka.
2. Kunci dompet dan kunci handle harus tetap terpisah.
3. Pertahankan `Referrer-Policy: no-referrer` di semua halaman.
4. Semua kartu ditampilkan sebagai teks biasa, bukan HTML.
5. AES-GCM memakai nonce acak baru buat tiap enkripsi, dan `(chainId, giftContract, claimKey)` diikat sebagai data tambahan (AAD). Server jadi nggak bisa menampilkan kartu di kado lain.
6. Kontrak cuma memberi izin baca tetap kepada pemilik data. Izin antarkontrak cuma sementara.
7. Kode kontrak di BscScan harus cocok dengan repo.

## Sinkronisasi akun

Akun Google/email mencadangkan handle, kunci handle, gift/link, dan 50 aktivitas terakhir secara terenkripsi di browser. Kunci enkripsi dan token akses diturunkan secara terpisah dari kunci wallet, dengan scope chain dan kontrak. Server hanya menyimpan hash token, ciphertext AES-GCM, nonce, dan revisi; tidak menerima email atau kunci wallet. Gabungan data dan compare-and-swap mencegah perangkat lama menimpa cadangan baru. Server masih dapat mengetahui waktu/ukuran permintaan, menolak layanan, atau memutar ulang cadangan; cadangan bukan jaminan ketersediaan. Kebocoran kunci wallet juga dapat membuka cadangan terenkripsi; password lokal bukan password cadangan server. Akun tamu tetap lokal. Kode pemulihan tetap penting jika sinkronisasi gagal.

## Batas kepercayaan menuju mainnet

- **`ConfidentialWrapper` (`cUSDC` proxy UUPS):** kontrak wrapper memiliki hak admin (`pause`, `blockUser`, `addObserver`). Di mainnet, kendali ini perlu dipindahkan ke tata kelola multisig dan timelock, dengan kebijakan observer yang transparan.
- **Potensi klaim `$0` pada `MIN_BATCH = 10`:** karena `withdrawStock` dan `collectProceeds` mensyaratkan minimal 10 kado dibuka sejak penarikan terakhir, kado bernilai `$0` (atau debu) berpotensi memicu pembukaan batch tanpa nilai nyata jika belum dibatasi.

## Kalau ada masalah

Pemilik kontrak menjeda kado dan patungan baru dengan `pause()`. Buka kado, batal, dan refund tetap jalan. Lalu pasang pengumuman, bantu refund kado yang bisa di-refund, lalu deploy kontrak baru dengan alamat baru. Kado lama tetap bisa dibaca dari halaman lama.
