# Starfall · spek sambungan website ↔ server ↔ mod

Starfall = daily pass 30 hari, harga Rp110.000 / ≈RM25 (sejak 15 Des 2026; sebelumnya Rp79.000 / RM17,90).
Per pembelian pemain dapat **1.000 Rex langsung** + **150 Rex per hari login selama 30 hari**
(maks 4.500), total 5.500 Rex kalau login tiap hari.

## 1. Yang sudah jalan (website + Supabase, live)

1. Pemain beli Starfall di `topup.html` (katalog `assets/catalog.js`, id `starfall`, maks 3 per order).
2. Order disimpan di tabel `orders`. Tiap Starfall jadi **2 unit** `rex500`
   (`units[].sf = "first"` dan `"part"`), jadi 1.000 Rex dikirim lewat produk yang sudah ada di mod.
3. Admin tekan **Acc & kirim** di `/admin` → edge function `topup` (aksi `approve`):
   - kirim `topup kirim <nick> rex500 <sub>` untuk tiap unit (sama seperti order Rex biasa),
   - tunggu sampai semua `sub` tercatat di `/world/ziellskills/gacha/codes.json`,
   - catat hak di tabel `starfall_passes` (satu baris per Starfall, kunci `unit_sub`),
   - tulis ulang file **`/world/ziellskills/starfall.json`** di server lewat API file panel.
4. Kalau file gagal ditulis (server/panel error), order tetap "Terkirim" dan admin bisa tekan
   **Sinkron Starfall ke server** di tab Starfall (aksi `starfall_sync`).

Aturan masa aktif (dihitung di Supabase, tanggal WIB / `Asia/Jakarta`):
- Hari ke-1 = tanggal WIB saat di-Acc. `end` = hari ke-30 (inklusif).
- Beli lagi saat masih aktif → masa baru mulai **sehari setelah `end` terakhir** (tidak tumpang tindih).
  1.000 Rex pembelian baru tetap langsung masuk.
- Tabel `starfall_passes` adalah sumber kebenaran. File di server hanya salinan.

## 2. Format `world/ziellskills/starfall.json` (ditulis website, mod HANYA membaca)

```json
{
  "format": 1,
  "updatedAt": "2026-12-12T03:00:00.000Z",
  "timezone": "Asia/Jakarta",
  "rexPerDay": 150,
  "passes": [
    { "id": "EV-ABC234", "order": "EV-ABC234", "nick": "Steve_123",
      "start": "2026-12-12", "end": "2027-01-10", "days": 30, "rexDaily": 150 }
  ]
}
```

- `id`: kunci unik hak (nomor unit). Pakai ini untuk mencatat klaim.
- `nick`: nama Minecraft persis seperti di order. Cocokkan **tanpa beda huruf besar/kecil**.
- `start`/`end`: tanggal WIB `yyyy-MM-dd`, keduanya inklusif.
- File memuat hak yang `end`-nya ≥ 3 hari lalu; hak lama dibuang dari file.
- File bisa ditulis ulang kapan saja saat server menyala.

## 3. Yang harus dibuat di mod (belum ada)

1. **Baca file**: saat server start, lalu cek `lastModified` tiap 60 detik dan baca ulang kalau berubah.
   File hilang/rusak → anggap kosong, log peringatan, jangan crash.
2. **Hari ini** = `LocalDate.now(ZoneId.of("Asia/Jakarta"))`.
3. **Kapan memberi**: saat pemain join, dan saat pengecekan 60 detik untuk pemain yang sedang online
   (supaya yang online lewat jam 00:00 WIB tetap dapat hari barunya tanpa relog).
4. **Aturan memberi**: cari hak milik pemain dengan `start ≤ hari ini ≤ end`. Kalau ada dan pemain
   belum klaim hari ini → beri `rexDaily` Rex (pakai fungsi tambah Rex yang sama dengan `topup kirim`),
   lalu pesan di chat, contoh: `✦ Starfall: +150 Rex (hari 3/30)`. Hari ke-N = `hari ini − start + 1`.
   Maksimal **satu** klaim per pemain per hari.
5. **Catat klaim** di file milik mod `world/ziellskills/starfall-claims.json`:
   `{ "<id hak>": ["2026-12-12", "2026-12-13"] }`. Simpan klaim **sebelum/bersamaan** dengan memberi
   Rex supaya restart tidak bikin dobel. Jangan pernah menulis `starfall.json`.
6. **Hari yang terlewat tidak diganti** (tidak login = hangus).
7. **Jangan** beri 1.000 Rex dari mod; itu sudah lewat 2 × `rex500` saat Acc.
8. Perintah (opsional tapi disarankan):
   - `/starfall` (pemain): sisa hari, sudah klaim hari ini atau belum, jam reset (00:00 WIB).
   - `/starfall reload` (OP/konsol): baca ulang `starfall.json` sekarang.
9. Tes pakai gametest dengan file palsu. Jangan tes ke server live dengan order sungguhan.

Catatan: kalau pemain ganti nama Minecraft, hak masih memakai nama lama. Ubah `nick` di tabel
`starfall_passes`, lalu tekan Sinkron Starfall di admin.

Nanti (opsional, versi mod berikutnya): kalau mod punya produk `starfall` sendiri di `topup kirim`,
ganti 2 unit `rex500` di edge function `topup` (aksi `create`) jadi satu unit `starfall`.
