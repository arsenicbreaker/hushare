# PRD Hushare

Versi 1.0, 26 Desember 2026. Target: track Zama, BNB Privacy Hackathon. Jaringan: BSC testnet (chain 97).

## Ringkasan

Hushare bikin teman-teman bisa patungan ngasih kado saham. Nominal tiap orang, total, dan jenis sahamnya terenkripsi di blockchain. Penerima membuka kado tanpa memasang dompet dan tanpa bayar gas.

**Kalimat produk:** "Gift stocks together. Nobody sees who gave how much, or what's inside."

## Masalah

1. Patungan bikin orang malu, karena nominal kecil kelihatan.
2. Kado di blockchain publik membocorkan isi kejutan dan aset penerima.
3. Penerima yang belum punya dompet kripto susah menerima token.

## Pengguna

| Peran | Kebutuhan | Yang bikin dia pergi |
| --- | --- | --- |
| Ani, pembuat kado | Kumpulin uang tanpa nagih, kasih kejutan | Harus menjelaskan dompet ke semua teman |
| Budi, pemberi | Ikut sesuai kemampuan tanpa dilihat | Nominalnya ketahuan |
| Maya, penerima | Buka kado dalam satu menit | Disuruh pasang dompet atau beli BNB |
| Juri | Bukti bahwa rahasianya nyata | Harus menunggu orang lain atau membaca kode dulu |

## Tujuan dan ukuran

| Tujuan | Ukuran lulus |
| --- | --- |
| Alur lengkap jalan di testnet | Bikin, 3 patungan, buka, dan refund, masing-masing punya transaksi asli |
| Mudah dipakai orang baru | 4 dari 5 penguji menyelesaikan alur tanpa bantuan |
| Cepat dicoba juri | Kado contoh terbuka di bawah 2 menit |
| Rahasia bisa dicek | Halaman bukti menolak pembaca tanpa izin, langsung dari jaringan Zama |

**Bukan tujuan versi ini:** saham asli, jual beli saham, mainnet, aplikasi ponsel, penyamaran alamat pemberi, lebih dari satu saham per kado.

## Kebutuhan fungsi

P0 wajib ada saat submit. P1 dikerjakan setelah semua P0 lulus. P2 setelah hackathon. Kolom MVP mencatat kode per 26 Desember 2026, yang baru jalan di jaringan lokal.

| ID | Prioritas | Fitur | Dianggap selesai kalau | MVP |
| --- | --- | --- | --- | --- |
| F01 | P0 | Login | Email atau Google menghasilkan dompet, tanpa frasa pemulihan | Email sudah lewat Privy, Google belum. Akun otomatis di browser tetap ada, dengan password dan kode pemulihan |
| F02 | P0 | Saldo demo | Akun baru dapat $500 terenkripsi dan sedikit tBNB dari satu klik, sekali per akun | Ada, otomatis saat pertama dipakai |
| F03 | P0 | Bikin kado | Pilihan saham dienkripsi di browser; batas waktu bisa dipilih | Ada, 15 menit sampai 4 minggu |
| F04 | P0 | Link patungan | Orang yang membuka link melihat nama penerima, batas waktu, jumlah pemberi, dan hasil cek tujuan | Ada |
| F05 | P0 | Patungan | Nominal dienkripsi sebelum dikirim; pemberi melihat nominal yang benar-benar masuk | Ada |
| F06 | P0 | Kirim lewat link | Link pembuka berisi kunci di bagian yang nggak dikirim ke server | Ada |
| F07 | P0 | Kirim ke @handle | Pembuat kado nggak bisa membuka kado; pemberi bisa memverifikasi tujuannya | Ada |
| F08 | P0 | Buka kado | Penerima tanpa tBNB menerima saham, lalu melihat jenis dan jumlahnya | Ada |
| F09 | P0 | Refund | Setelah batas waktu atau batal, pemberi menerima nominal persis dari satu klik, tanpa bayar gas | Ada |
| F10 | P0 | Batalkan kado | Cuma pembuat, cuma sebelum dibuka dan sebelum batas waktu | Ada |
| F11 | P0 | Halaman bukti | Menampilkan data di blockchain di sebelah data yang bisa dibaca akun itu | Ada |
| F12 | P0 | Label tiruan | "Mock stock, testnet only" di semua layar yang menampilkan saham | Ada |
| F13 | P0 | Kartu ucapan | Empat gambar dan catatan maksimal 500 karakter, cuma terbaca pembuka kado | Ada |
| F14 | P1 | Kado contoh buat juri | Kado siap dibuka yang dibuat otomatis per pengunjung | Belum |
| F15 | P1 | Target patungan | Publik cuma tahu "sudah tercapai" atau belum | Belum |
| F16 | P1 | Data pembuka di blockchain | Kado @handle tetap bisa dibuka walau server hilang | Ada |
| F18 | P1 | Refund otomatis | Pemberi menerima uang tanpa klik apa pun setelah batas waktu | Ada. Maksimal 20 pemberi per kado, sisanya satu klik |
| F19 | P1 | Kado 15 menit | Juri bisa mencoba refund karena lewat waktu dalam satu sesi | Ada |
| F17 | P2 | Beberapa saham per kado | Bobot tiap saham juga terenkripsi | Belum |

## Kebutuhan lain

| Area | Syarat |
| --- | --- |
| Kecepatan | Halaman utama tampil di bawah 2,5 detik di 4G. Proses enkripsi selalu menunjukkan tahapnya |
| Ponsel | Semua alur jalan di lebar 360 px |
| Aksesibilitas | WCAG 2.2 AA, bisa dipakai dengan keyboard, animasi bisa dimatikan |
| Bahasa | Antarmuka bahasa Inggris |
| Ketahanan | Refund tetap bisa dipanggil langsung di BscScan kalau website mati |
| Log | Nggak pernah menyimpan nominal, kunci, isi link setelah `#`, atau isi kartu |

## Aturan bisnis

- Satu kado berisi satu dari empat saham tiruan. Satu orang maksimal $10.000 per kado.
- Uang tetap dalam dolar sampai kado dibuka. Harga saham mengikuti harga saat dibuka. Di demo harganya tetap.
- Refund selalu dalam dolar, sebesar nominal masing-masing.
- Kado yang sudah dibuka nggak bisa dibatalkan atau di-refund.
- Kado dengan kurang dari tiga pemberi menampilkan peringatan bahwa nominal lebih gampang ditebak.

## Ketergantungan

Layanan Zama testnet, BSC testnet, Postgres, Vercel, dan dompet server berisi tBNB. Rencana kalau salah satunya mati ada di [ROADMAP.md](ROADMAP.md#risiko).

## Setelah hackathon

Zama menargetkan mainnet BNB Chain di 2027. Sebelum memakai uang asli, Hushare butuh audit luar, penerbit saham token yang mengizinkan kado, sumber harga, penyedia saham, pemeriksaan negara pengguna, dan nasihat hukum soal hadiah aset serta pajaknya.
