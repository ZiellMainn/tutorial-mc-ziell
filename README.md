# Evanthe · website server

Website server Evanthe (Bahasa Melayu / Indonesia / English), tema autumn cerah. Buka lewat GitHub Pages.

| Halaman | Isi |
|---|---|
| `index.html` | **Beranda**: pengenalan fitur server dan mod Evanthe Skills |
| `tutorial.html` | **Cara masuk**: tutorial download & masuk server, file mod, changelog |
| `topup.html` | **Top up**: katalog Rex, Starfall, Battle Pass Premium + leaderboard top up bulanan |
| `furniture.html` | **Furniture Catalog**: semua furnitur + blok bangunan House Shop (gambar, ukuran, harga, fungsi), filter koleksi / fungsi / tempat, pencarian |
| `syarat.html`, `refund.html`, `faq.html`, `kontak.html` | Halaman wajib untuk daftar payment gateway |

Gaya & efek bersama ada di `assets/site.css` dan `assets/fx.js` (tanpa library, tanpa build).
Animasi di Beranda ada di `img/show/` (animated WebP dari GIF senjata).

## Top up
Semua yang perlu diubah ada di bagian `<script>` paling atas `topup.html`:
- `TOPUP.checkoutUrl`: link pembayaran dari payment gateway. Selama kosong, tombol Beli
  menampilkan teks pesanan untuk dikirim ke admin. Bisa pakai `{id}`, `{user}`, `{harga}`.
- `TOPUP.kontak`: link chat admin (Discord/WhatsApp), boleh kosong.
- `CATALOG`: daftar paket dan harga.

**Starfall** (1.000 Rex langsung + 150 Rex/hari login selama 30 hari): alur Acc → server dan
tugas mod dijelaskan di [`STARFALL.md`](STARFALL.md).

**Leaderboard** di `topup.html#leaderboard`: total top up per nama Minecraft dari pesanan yang
sudah dikonfirmasi, per bulan WIB (aksi `leaderboard` di edge function `topup`).

**Kirim manual (server down)** di `admin/`: tiap order yang belum selesai punya dua jalan.
"Acc & kirim otomatis" = alur biasa (`topup kirim` ke server lewat panel). Centang
"Udah dikirim manual lewat command Minecraft" → isi nama staff (+ catatan opsional) → "Tandai selesai":
order jadi `sent` **tanpa** command ke server (aksi `fulfill_manual`), dengan kolom
`fulfilled_manually`, `fulfilled_by`, `fulfilled_at` (migration `004_manual_fulfill.sql`).
Order Starfall tetap dicatat hak hariannya; kalau server mati, tekan Sinkron Starfall setelah nyala.

**Deploy edge function `topup`**: fungsi di Supabase cuma stub yang meng-import
`supabase/functions/topup/index.ts` dari repo ini di commit tertentu. Ganti commit di stub lalu deploy ulang.

Teks Beranda ada di `window.PAGE_T` di bawah `index.html`.

## Furniture Catalog
Halaman `furniture.html` (script `assets/furniture.js`) membaca `furniture-catalog.json` dan gambar
`img/furniture/<id>.webp`. Jumlah, koleksi, filter dan tag dihitung otomatis dari JSON.

**Tambah furnitur baru:**
1. Tambah satu entri di array `furniture` di `furniture-catalog.json` (contoh: salin entri yang mirip).
   Yang dipakai halaman: `id`, `name.en`, `category.key` + `category.en` (key baru = koleksi baru),
   `stars`, `size` (x/y/z blok), `placement` (`floor`/`wall`/`ceiling`), `season` (`null` atau `"winter"`),
   `family` (furnitur satu desain beda warna pakai family yang sama), `interactive`,
   `interaction.type` + `interaction.how.en` + `interaction.slots`, dan `get`.
2. Buat gambarnya: `python tools/furniture-render/render_furniture.py <folder_jar> <tekstur_vanilla> img/furniture <id>`
   (cara lengkap ada di atas file script). Tanpa gambar, kartu tetap tampil dengan tanda "?".
3. Commit & push. Tidak perlu ubah HTML/JS.

**Blok bangunan House Shop** tampil di bawah furnitur, dikelompokkan per `kind` (Walls, Wallpaper,
Floors, Paths & Garden, Windows, Trim & Window Frames, Doors & Shutters, Roofs, Stairs & Railing), atau per `group` kalau diisi. Datanya di `house_blocks.blocks`
di JSON (`id`, `name.en`, `kind`, `tool`, `count`, `rex`, `image`, `group`). Pintu dan shutter otomatis dapat tag OPEN.
Blok baru: tambah entri di `house_blocks.blocks`, lalu render gambarnya:
`python tools/furniture-render/render_furniture.py --house <folder_jar> <tekstur_vanilla> img/house <id>`.

**Tag fungsi** (warna border kartu) diatur di `TAGS` paling atas `assets/furniture.js`, berdasarkan
`interaction.type`: seat, bed, lamp, door, deco, sink, stove, cook, kettle, chop, blend, bake, mix, grind,
eat, drink, sound. Jenis baru otomatis tampil sebagai tag USE sampai ditambahkan ke `TAGS`.
Teks halaman ini bahasa Inggris. Nama yang berisi "ziell" otomatis tampil sebagai "Evanthe".

## Data usaha & kontak
Isi `assets/kontak.js` (nama usaha, pemilik, email, telepon, alamat, Discord). Data ini otomatis muncul di
halaman Kontak, Syarat & Ketentuan, dan Kebijakan Refund. Selama kosong, tampil "belum diisi" berwarna kuning.
Isi persis sama dengan data yang didaftarkan ke payment gateway.

## Upload file mod
Taruh file di folder `files/` dengan nama persis:
- `files/ziellskills.jar` — mod Evanthe Skills terbaru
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
Kalau alamat website kamu bukan `https://evanthe.my.id/`, ganti alamat itu di bagian
`og:url` / `og:image` di atas `index.html`, `tutorial.html`, dan `topup.html`. Discord menyimpan preview lama beberapa saat; untuk tes, tambahkan `?v=2` di akhir link.

## Server pembayaran (iPaymu)
Folder `server/` berisi backend kecil (Node, tanpa dependency) untuk VPS:
buat transaksi iPaymu → terima callback → cek ulang ke iPaymu → bikin kode lewat API panel
(`redeemcode add <KODE> <produk> <ref> <nama>`, butuh mod 1.1.4) → kode tampil di `topup-selesai.html`.

Setup VPS (Ubuntu 24.04, sebagai root): `bash server/deploy/setup.sh evanthe.my.id`
lalu isi `/etc/evanthe-pay.env` (VA & API key iPaymu, key panel) dan `systemctl restart evanthe-pay`.
Website di VPS ditarik otomatis dari GitHub tiap 5 menit. Di GitHub Pages tombol Beli tetap mode chat admin.
