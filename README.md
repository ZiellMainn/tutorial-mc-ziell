# Tutorial masuk server

Halaman tutorial (Java lewat CurseForge atau manual, plus Bedrock) yang di-host gratis di GitHub Pages.

```
index.html          <- halamannya
files/
  fabric-lite.zip   <- modpack (sudah ada)
  ziellskills.jar   <- TAMBAHKAN sendiri (hasil build)
```

## Cara upload ke GitHub (lewat browser, tanpa git)

1. Buka https://github.com dan login. Klik **New repository**.
2. Isi nama, misalnya `tutorial-server`. Pilih **Public**. Klik **Create repository**.
3. Klik tautan **uploading an existing file**.
4. Seret **isi** folder ini ke halaman itu: `index.html` dan folder `files` (pastikan `ziellskills.jar` sudah ada di dalam `files`).
5. Klik **Commit changes**.

## Aktifkan GitHub Pages

1. Di repository, buka **Settings** → **Pages**.
2. Bagian **Build and deployment**: Source = **Deploy from a branch**.
3. Branch = **main**, folder = **/ (root)**, klik **Save**.
4. Tunggu 1-2 menit. Alamatnya akan tampil di halaman itu, bentuknya:
   `https://NAMA-GITHUB-KAMU.github.io/tutorial-server/`
5. Tempel link itu di Discord.

## Cara memperbarui

- **Ganti file** (misalnya jar baru): di repository, buka folder `files`, klik **Add file** → **Upload files**, upload file dengan **nama yang sama**, lalu **Commit changes**.
- **Tambah, hapus, atau ganti versi di tabel**: klik `index.html` → ikon pensil (Edit) → ubah daftar `FILES` di bagian atas `<script>` (ada petunjuknya di situ) → **Commit changes**.
- Perubahan tampil di web sekitar 1 menit setelah commit.

## Catatan

- Lewat browser, GitHub membatasi satu file **maksimal 25 MB**. Kalau file lebih besar, pakai **GitHub Desktop** atau **Releases**, lalu isi `url` di daftar `FILES` dengan link file tersebut.
- Repository harus **Public** supaya halaman bisa dibuka semua orang (pada akun gratis).

## Gambar petunjuk (opsional)

Taruh tangkapan skrin di folder `img/` dengan nama yang tertulis di `img/BACA-SAYA.txt`
(misalnya `cf-open-folder.png`). Gambar akan muncul otomatis di langkah yang sesuai.
File yang tidak ada tidak ditampilkan, jadi boleh diisi bertahap.

## Changelog dan senarai fail

Di `index.html`, cari `SENARAI FAIL` dan `CHANGELOG` di bagian atas `<script>`.
Tambah versi baru di paling atas senarai CHANGELOG, lalu commit.
