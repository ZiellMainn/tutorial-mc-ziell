# Evanthe · tutorial masuk server

Website tutorial (Bahasa Melayu / Indonesia / English) dengan ilustrasi animasi buatan sendiri,
tanpa screenshot. Buka lewat GitHub Pages.

## Upload file mod
Taruh file di folder `files/` dengan nama persis:
- `files/ziellskills.jar` — mod Ziell Skills terbaru
- `files/farmersdelight.jar` — Farmer's Delight (mod wajib)

Di GitHub: buka folder `files` → **Add file** → **Upload files** → seret file → **Commit changes**.
Selama file belum ada, tombolnya tampil "Belum tersedia"; setelah di-upload langsung aktif.

## Edit isi
Semua yang sering diubah ada di bagian `<script>` dalam `index.html`:
- `var FILES` — daftar file + versi yang ditampilkan
- `var CHANGELOG` — catatan update (entri baru di paling atas)
- `var T` — semua teks halaman per bahasa (`ms`, `id`, `en`)

## GitHub Pages
Settings → Pages → Source: **Deploy from a branch** → Branch `main`, folder `/ (root)` → Save.

## Preview link di Discord
Gambar preview: `img/og.png` (1200x630). Ikon website: `favicon.ico` dan `img/icon-*.png`.
Kalau alamat GitHub Pages kamu bukan `https://ziellmainn.github.io/tutorial-mc-ziell/`, ganti alamat itu di bagian
`og:url` / `og:image` di atas `index.html`. Discord menyimpan preview lama beberapa saat; untuk tes, tambahkan `?v=2` di akhir link.
