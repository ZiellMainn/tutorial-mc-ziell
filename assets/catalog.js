/* =====================================================================
   KATALOG TOP UP  (dipakai halaman topup.html DAN server pembayaran)
   Battle Pass 79K dari fal; Rex = 30 Rp/Rex + bonus.
   mod      : ID produk di mod Evanthe Skills (redeemcode add <KODE> <mod>)
   kategori : "rex" | "pass" | "starfall" | "bundle" | "series"
   gambar   : gambar kotak (opsional), menggantikan ikon.
   Series   : mod "series_*" butuh mod Evanthe versi baru di server (kepemilikan permanen).
   harga    : angka rupiah. hargaCoret: harga sebelum diskon (boleh null).
   rm       : harga dalam Ringgit (perkiraan, dibulatkan). rmCoret: versi coret.
              Kurs yang dipakai ada di CATALOG_KURS di bawah. Pembayaran tetap
              dalam Rupiah lewat QRIS; harga RM hanya panduan untuk pemain Malaysia.
   label    : pita kecil di pojok kartu (boleh "").
   warna    : warna kotak gambar.
   maxQty   : maks jumlah per order (default 10).
   Starfall : mod "starfall" bukan produk mod. Saat di-Acc, server mengirim 2 × rex500
              (1.000 Rex) dan mencatat hak 150 Rex/hari selama 30 hari (lihat STARFALL.md).
   ===================================================================== */
var CATALOG = [
  { id:"rex-500", mod:"rex500",   kategori:"rex",    ikon:"500",  nama:"500 Rex",   harga:15000,  hargaCoret:null, rm:3.50, rmCoret:null,   label:"",          warna:"#b99cf0",
    isi:{ ms:"Pek kecil untuk wish dan kedai.", id:"Paket kecil buat wish dan toko.", en:"A small pack for wishes and the shop." } },
  { id:"rex-1200", mod:"rex1200",  kategori:"rex",    ikon:"1.2K", nama:"1.200 Rex", harga:29000,  hargaCoret:36000, rm:6.90, rmCoret:8.20,  label:"+20%",      warna:"#f07fb2",
    isi:{ ms:"1.000 Rex + 200 bonus.", id:"1.000 Rex + bonus 200.", en:"1,000 Rex + 200 bonus." } },
  { id:"rex-3200", mod:"rex3200",  kategori:"rex",    ikon:"3.2K", nama:"3.200 Rex", harga:69000,  hargaCoret:96000, rm:15.90, rmCoret:21.90,  label:"Popular",   warna:"#e0679b",
    isi:{ ms:"2.500 Rex + 700 bonus.", id:"2.500 Rex + bonus 700.", en:"2,500 Rex + 700 bonus." } },
  { id:"rex-6800", mod:"rex6800",  kategori:"rex",    ikon:"6.8K", nama:"6.800 Rex", harga:139000, hargaCoret:204000, rm:31.90, rmCoret:46.50, label:"Best value", warna:"#c44d8a",
    isi:{ ms:"5.000 Rex + 1.800 bonus.", id:"5.000 Rex + bonus 1.800.", en:"5,000 Rex + 1,800 bonus." } },
  { id:"starfall", mod:"starfall", kategori:"starfall", ikon:"✦", nama:"Starfall", harga:110000, hargaCoret:null, rm:25.00, rmCoret:null, label:"30 days", warna:"#8e7cf0", maxQty:3,
    isi:{ ms:"Terus dapat 1.000 Rex, kemudian 150 Rex setiap hari kamu log masuk selama 30 hari. Jumlah 5.500 Rex kalau log masuk setiap hari.",
          id:"Langsung dapat 1.000 Rex, lalu 150 Rex tiap hari kamu login selama 30 hari. Total 5.500 Rex kalau login tiap hari.",
          en:"1,000 Rex right away, then 150 Rex every day you log in for 30 days. 5,500 Rex in total if you log in daily." } },
  { id:"pass-premium", mod:"pass", kategori:"pass", ikon:"★",   nama:"Battle Pass Premium", harga:79000, hargaCoret:null, rm:17.90, rmCoret:null, label:"Season", warna:"#6cc4a1",
    isi:{ ms:"Buka laluan Premium musim ini: Astral & Rex setiap level, gelaran, halo, Echo Skull, Echo Warden Bow.",
          id:"Buka jalur Premium season ini: Astral & Rex tiap level, titel, halo, Echo Skull, Echo Warden Bow.",
          en:"Unlocks this season's Premium track: Astral & Rex every level, title, halo, Echo Skull, Echo Warden Bow." } },
  { id:"bundle-start", mod:"starter", kategori:"bundle", ikon:"✽", nama:"Starter Bundle", harga:99000, hargaCoret:115000, rm:22.50, rmCoret:26.20, label:"Hemat", warna:"#6b4a7e",
    isi:{ ms:"Battle Pass Premium + 1.200 Rex.", id:"Battle Pass Premium + 1.200 Rex.", en:"Premium Battle Pass + 1,200 Rex." } },
  { id:"series-ruby", mod:"series_ruby", kategori:"series", ikon:"", gambar:"img/skins/series-ruby.webp", nama:"Ruby", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#e0315b", maxQty:1,
    isi:{ ms:"5 senjata dalam 6 warna (30 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"5 senjata dalam 6 warna (30 skin). Permanen di wardrobe, tanpa Starfall.", en:"5 weapons in 6 colours (30 skins). Yours for good, no Starfall needed." } },
  { id:"series-purple", mod:"series_purple", kategori:"series", ikon:"", gambar:"img/skins/series-purple.webp", nama:"Purple World", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#8a4fd0", maxQty:1,
    isi:{ ms:"8 senjata dalam 6 warna (48 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"8 senjata dalam 6 warna (48 skin). Permanen di wardrobe, tanpa Starfall.", en:"8 weapons in 6 colours (48 skins). Yours for good, no Starfall needed." } },
  { id:"series-medieval", mod:"series_medieval", kategori:"series", ikon:"", gambar:"img/skins/series-medieval.webp", nama:"Medieval", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#8d97a8", maxQty:1,
    isi:{ ms:"6 senjata dalam 6 warna (36 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"6 senjata dalam 6 warna (36 skin). Permanen di wardrobe, tanpa Starfall.", en:"6 weapons in 6 colours (36 skins). Yours for good, no Starfall needed." } },
  { id:"series-valentine", mod:"series_valentine", kategori:"series", ikon:"", gambar:"img/skins/series-valentine.webp", nama:"Valentine", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#ff7eb6", maxQty:1,
    isi:{ ms:"10 senjata dalam 6 warna (60 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"10 senjata dalam 6 warna (60 skin). Permanen di wardrobe, tanpa Starfall.", en:"10 weapons in 6 colours (60 skins). Yours for good, no Starfall needed." } },
  { id:"series-mage", mod:"series_mage", kategori:"series", ikon:"", gambar:"img/skins/series-mage.webp", nama:"Mage", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#5fb3c8", maxQty:1,
    isi:{ ms:"Topi, jubah, seluar, but, staff dan scythe dalam 7 warna (42 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"Topi, jubah, celana, sepatu, staff dan scythe dalam 7 warna (42 skin). Permanen di wardrobe, tanpa Starfall.", en:"Hat, robe, pants, boots, staff and scythe in 7 colours (42 skins). Yours for good, no Starfall needed." } },
  { id:"series-feral", mod:"series_feral", kategori:"series", ikon:"", gambar:"img/skins/series-feral.webp", nama:"Feral Fantasy", harga:199000, hargaCoret:null, rm:45.00, rmCoret:null, label:"", warna:"#e08a3c", maxQty:1,
    isi:{ ms:"Telinga dan ekor 6 haiwan dalam 7 warna (84 skin). Kekal dalam wardrobe, tanpa Starfall.", id:"Telinga dan ekor 6 hewan dalam 7 warna (84 skin). Permanen di wardrobe, tanpa Starfall.", en:"Ears and tails of 6 animals in 7 colours (84 skins). Yours for good, no Starfall needed." } }
];
/* Kurs patokan harga RM (cek 11 Des 2026: sekitar Rp4.390–4.460 per RM1). */
var CATALOG_KURS = { idrPerRm: 4400, tanggal: "11 Des 2026" };
if (typeof module !== "undefined") module.exports = CATALOG;
