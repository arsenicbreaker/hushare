# Koin kaca

Satu koin buat setiap saham dan reksa dana tokenized di BNB Chain (bStocks, xStocks, Ondo). Bentuk kacanya dihitung di `glass.py`, logonya dari penerbit token.

```sh
pip install pillow numpy
python3 fetch.py   # daftar, harga, dan logo, ke ./source
python3 build.py   # daftar saham untuk aplikasi dan kontrak, plus koinnya (sekitar 30 detik)
```

- Nomor saham di onchain adalah urutannya di `packages/shared/src/stocks.json`. Saham lama tidak pernah pindah. Yang baru masuk di belakang, empat sekaligus.
- Empat koin dalam satu rak ada di satu file, jadi server tidak tahu saham mana yang dipilih.
- Harga adalah harga demo yang tidak berubah. Kalau penerbit tidak memberi harga hari itu, dipakai $100. Harga di bawah $1 dinaikkan ke $1, karena kontrak menolak yang lebih murah.
- `bstocks.json` disalin dari daftar produk Binance pada 28 Desember 2026.
