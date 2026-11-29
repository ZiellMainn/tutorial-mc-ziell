# Tutorial masuk server Ziell SMP

Website tutorial (Bahasa Melayu / Indonesia / English) dengan ilustrasi animasi buatan sendiri,
tanpa screenshot. Buka lewat GitHub Pages.

## Upload file mod
Taruh file di folder `files/` dengan nama persis:
- `files/ziellskills.jar` — mod Ziell Skills terbaru
- `files/fabric-lite.zip` — modpack untuk CurseForge

Di GitHub: buka folder `files` → **Add file** → **Upload files** → seret file → **Commit changes**.
Selama file belum ada, tombolnya tampil "Belum tersedia"; setelah di-upload langsung aktif.

## Edit isi
Semua yang sering diubah ada di bagian `<script>` dalam `index.html`:
- `var FILES` — daftar file + versi yang ditampilkan
- `var CHANGELOG` — catatan update (entri baru di paling atas)
- `var T` — semua teks halaman per bahasa (`ms`, `id`, `en`)

## GitHub Pages
Settings → Pages → Source: **Deploy from a branch** → Branch `main`, folder `/ (root)` → Save.
