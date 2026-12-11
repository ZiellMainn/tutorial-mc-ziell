# Evanthe · website server

Website server Evanthe (Bahasa Melayu / Indonesia / English), tema autumn cerah. Buka lewat GitHub Pages.

| Halaman | Isi |
|---|---|
| `index.html` | **Beranda**: pengenalan fitur server dan mod Ziell Skills |
| `tutorial.html` | **Cara masuk**: tutorial download & masuk server, file mod, changelog |
| `topup.html` | **Top up**: katalog Rex & Battle Pass Premium |
| `syarat.html`, `refund.html`, `faq.html`, `kontak.html` | Halaman wajib untuk daftar payment gateway |

Gaya & efek bersama ada di `assets/site.css` dan `assets/fx.js` (tanpa library, tanpa build).
Animasi di Beranda ada di `img/show/` (animated WebP dari GIF senjata).

## Top up
Semua yang perlu diubah ada di bagian `<script>` paling atas `topup.html`:
- `TOPUP.checkoutUrl`: link pembayaran dari payment gateway. Selama kosong, tombol Beli
  menampilkan teks pesanan untuk dikirim ke admin. Bisa pakai `{id}`, `{user}`, `{harga}`.
- `TOPUP.kontak`: link chat admin (Discord/WhatsApp), boleh kosong.
- `CATALOG`: daftar paket. **Harga di sana masih contoh**, ganti sebelum dipakai.

Teks Beranda ada di `window.PAGE_T` di bawah `index.html`.

## Data usaha & kontak
Isi `assets/kontak.js` (nama usaha, pemilik, email, telepon, alamat, Discord). Data ini otomatis muncul di
halaman Kontak, Syarat & Ketentuan, dan Kebijakan Refund. Selama kosong, tampil "belum diisi" berwarna kuning.
Isi persis sama dengan data yang didaftarkan ke payment gateway.

## Upload file mod
Taruh file di folder `files/` dengan nama persis:
- `files/ziellskills.jar` — mod Ziell Skills terbaru
- `files/farmersdelight.jar` — Farmer's Delight (mod wajib)

Di GitHub: buka folder `files` → **Add file** → **Upload files** → seret file → **Commit changes**.
Selama file belum ada, tombolnya tampil "Belum tersedia"; setelah di-upload langsung aktif.

## Edit isi
Semua yang sering diubah ada di bagian `<script>` dalam `tutorial.html`:
- `var FILES` — daftar file + versi yang ditampilkan
- `var CHANGELOG` — catatan update (entri baru di paling atas)
- `var T` — semua teks halaman per bahasa (`ms`, `id`, `en`)

## GitHub Pages
Settings → Pages → Source: **Deploy from a branch** → Branch `main`, folder `/ (root)` → Save.

## Preview link di Discord
Gambar preview: `img/og.png` (1200x630). Ikon website: `favicon.ico` dan `img/icon-*.png`.
Kalau alamat GitHub Pages kamu bukan `https://ziellmainn.github.io/tutorial-mc-ziell/`, ganti alamat itu di bagian
`og:url` / `og:image` di atas `index.html`, `tutorial.html`, dan `topup.html`. Discord menyimpan preview lama beberapa saat; untuk tes, tambahkan `?v=2` di akhir link.
