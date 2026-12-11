/* =====================================================================
   DATA USAHA & KONTAK  (isi di sini, otomatis tampil di semua halaman)
   Kosong = tampil "belum diisi" berwarna kuning.
   Isi PERSIS sama dengan data yang didaftarkan ke payment gateway.
   ===================================================================== */
var KONTAK = {
  namaUsaha: "",   // contoh: "Evanthe Store"
  pemilik:   "",   // nama pemilik sesuai KTP
  email:     "",   // email usaha
  telepon:   "",   // nomor telepon / WhatsApp, contoh: "+62 812-xxxx-xxxx"
  alamat:    "",   // alamat usaha lengkap
  discord:   "",   // link undangan Discord server (boleh kosong)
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
        else if (k === "discord") { el.href = v; el.target = "_blank"; el.rel = "noopener"; }
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
})();
