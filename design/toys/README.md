# Karakter Hushare

Semua karakter, koin, kado, dan kartu dibuat sendiri dari kode di folder ini.

1. `npm install --no-save three @playwright/test`, lalu `node render.mjs`: menyusun tiap adegan di browser dan menyimpannya ke `out/` (`.glb` dan `.json`).
2. `python gloss.py [--draft] [adegan]`: butuh `pip install bpy`. Blender memberi permukaan glossy dan cahaya studio, lalu menyimpan `out/<adegan>.png`.
3. `python pack.py ../../apps/web`: butuh Pillow. Mewarnai bayangan dan menulis `.webp` ke aplikasi web.

`toys.js` berisi bentuk karakter, `scenes.js` berisi adegannya. Ukuran file dicatat di `apps/web/src/components/toy.tsx`.
