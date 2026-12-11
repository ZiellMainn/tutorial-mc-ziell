/* =====================================================================
   DATA USAHA & KONTAK  (isi di sini, otomatis tampil di semua halaman)
   Kosong = tampil "belum diisi" berwarna kuning.
   Isi PERSIS sama dengan data yang didaftarkan ke payment gateway.
   ===================================================================== */
var KONTAK = {
  namaUsaha: "Evanthe",
  pemilik:   "",   // nama pemilik sesuai KTP
  email:     "ichinoseziell@gmail.com",
  telepon:   "0812-2954-6788",   // juga dipakai untuk link WhatsApp
  alamat:    "Kota Malang, Jawa Timur, Indonesia",
  discord:   "https://discord.gg/GD69PUf7f",   // link undangan server ATAU username Discord
  jam:       "Setiap hari, 10.00 – 22.00 WIB"   // jam layanan, ubah sesuai kenyataan
};

(function(){
  function fill(){
    document.querySelectorAll("[data-k]").forEach(function(el){
      var k = el.getAttribute("data-k"), v = (KONTAK[k] || "").trim();
      if (!v) { el.textContent = "belum diisi"; el.classList.add("todo"); if (el.tagName === "A") el.removeAttribute("href"); return; }
      el.classList.remove("todo"); el.textContent = v;
      if (el.tagName === "A") {
        if (k === "email") el.href = "mailto:" + v;
        else if (k === "telepon") el.href = "https://wa.me/" + v.replace(/[^0-9]/g, "").replace(/^0/, "62");
        else if (k === "discord") {
          if (/^https?:\/\//.test(v)) { el.href = v; el.target = "_blank"; el.rel = "noopener"; }
          else { el.removeAttribute("href"); el.textContent = v + " (username)"; }
        }
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
