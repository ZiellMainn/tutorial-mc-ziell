/* =====================================================================
   LIVE CHAT Evanthe
   Bot FAQ (gratis, jalan di browser) → kalau nggak ketemu jawaban,
   pengunjung bisa lanjut chat dengan admin. Pesan ke admin disimpan di
   Supabase (aksi chat_start / chat_send / chat_poll) dan muncul di
   aplikasi admin (evanthe.my.id/admin) dengan notifikasi.
   Tambah/ubah jawaban bot di daftar KB di bawah.
   ===================================================================== */
(function(){
  if (window.__evChat) return; window.__evChat = 1;
  var ROOT = (document.currentScript && document.currentScript.src || "").replace(/assets\/chat\.js.*$/, "");
  function lang(){ return (window.EV && EV.lang && EV.lang()) || "id"; }
  function L(o){ return typeof o === "string" ? o : (o[lang()] || o.id); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function rp(n){ return "Rp" + Number(n).toLocaleString("id-ID"); }
  var T = {
    pill: { id: "Live Chat", ms: "Live Chat", en: "Live Chat" },
    title: { id: "Bantuan Evanthe", ms: "Bantuan Evanthe", en: "Evanthe help" },
    sub: { id: "Bot menjawab langsung · admin siap bantu", ms: "Bot menjawab segera · admin sedia membantu", en: "Bot answers instantly · admin can help" },
    hello: { id: "Halo! 👋 Aku bot Evanthe. Tanya soal top up, cara bayar, status pesanan, atau cara masuk server. Kalau aku nggak bisa jawab, kamu bisa chat langsung dengan admin.",
      ms: "Hai! 👋 Saya bot Evanthe. Tanya tentang top up, cara bayar, status pesanan atau cara masuk server. Kalau saya tak dapat jawab, kamu boleh chat terus dengan admin.",
      en: "Hi! 👋 I'm the Evanthe bot. Ask about top ups, paying, order status or joining the server. If I can't answer, you can chat with the admin." },
    ph: { id: "Tulis pertanyaan…", ms: "Tulis soalan…", en: "Type a question…" },
    phAdmin: { id: "Tulis pesan untuk admin…", ms: "Tulis mesej untuk admin…", en: "Message the admin…" },
    send: { id: "Kirim", ms: "Hantar", en: "Send" },
    miss: { id: "Maaf, aku belum ngerti pertanyaan itu 🙏 Mau tanya langsung ke admin?", ms: "Maaf, saya belum faham soalan itu 🙏 Mahu tanya terus kepada admin?", en: "Sorry, I didn't get that 🙏 Want to ask the admin directly?" },
    toAdmin: { id: "Chat dengan admin", ms: "Chat dengan admin", en: "Chat with admin" },
    nick: { id: "Nama Minecraft (opsional)", ms: "Nama Minecraft (pilihan)", en: "Minecraft name (optional)" },
    adminIntro: { id: "Tulis pertanyaanmu untuk admin. Admin biasanya membalas dalam beberapa jam; balasan muncul di sini, jadi kamu boleh tutup halaman dan buka lagi nanti di perangkat yang sama.",
      ms: "Tulis soalan kamu untuk admin. Admin biasanya membalas dalam beberapa jam; balasan muncul di sini, jadi kamu boleh tutup halaman dan buka semula nanti pada peranti yang sama.",
      en: "Write your question for the admin. They usually reply within a few hours; replies show up here, so you can close the page and come back later on this device." },
    sent: { id: "Terkirim ke admin ✓ Tunggu balasannya di sini.", ms: "Dihantar kepada admin ✓ Tunggu balasan di sini.", en: "Sent to the admin ✓ Their reply will appear here." },
    fail: { id: "Gagal mengirim. Coba lagi sebentar.", ms: "Gagal menghantar. Cuba lagi sebentar.", en: "Couldn't send. Try again shortly." },
    many: { id: "Terlalu banyak pesan. Tunggu beberapa menit ya.", ms: "Terlalu banyak mesej. Tunggu beberapa minit.", en: "Too many messages. Please wait a few minutes." },
    admin: { id: "Admin", ms: "Admin", en: "Admin" },
    back: { id: "Kembali ke bot", ms: "Kembali ke bot", en: "Back to bot" },
    wa: { id: "atau WhatsApp", ms: "atau WhatsApp", en: "or WhatsApp" }
  };
  /* ---------- basis jawaban bot ---------- */
  function priceList(){
    if (!window.CATALOG) return "";
    return "\n" + CATALOG.map(function(x){ return "• " + x.nama + ": " + rp(x.harga) + (x.rm ? " (≈ RM" + x.rm.toFixed(2) + ")" : ""); }).join("\n");
  }
  var KB = [
    { k: ["harga", "berapa", "price", "how much", "murah", "mahal", "list", "daftar harga", "pricelist", "katalog"], chip: { id: "Daftar harga", ms: "Senarai harga", en: "Prices" },
      a: function(){ return L({ id: "Ini harga top up saat ini:", ms: "Ini harga top up sekarang:", en: "Current top up prices:" }) + (priceList() ||
        L({ id: " lihat di halaman Top up.", ms: " lihat di halaman Top up.", en: " see the Top up page." })) + "\n\n" + L({ id: "Beli di", ms: "Beli di", en: "Buy at" }) + " [[topup.html|Top up]]."; } },
    { k: ["bayar", "pembayaran", "qris", "payment", "pay", "transfer", "gopay", "ovo", "dana", "shopeepay", "e-wallet", "ewallet", "bank", "scan"], chip: { id: "Cara bayar", ms: "Cara bayar", en: "How to pay" },
      a: { id: "Cara bayar:\n1. Pilih paket (atau isi keranjang), tulis nama Minecraft, tekan Lanjut.\n2. Scan QRIS pakai e-wallet atau m-banking apa aja, bayar PAS sesuai nominal (ada 3 digit unik).\n3. Upload screenshot bukti bayar di halaman itu juga.\nAdmin cek lalu hadiah dikirim ke akunmu paling lambat 1 × 24 jam.",
        ms: "Cara bayar:\n1. Pilih pakej (atau isi troli), tulis nama Minecraft, tekan Teruskan.\n2. Imbas QRIS dengan e-wallet atau m-banking, bayar TEPAT jumlahnya (ada 3 digit unik).\n3. Muat naik tangkapan skrin bukti bayar di halaman yang sama.\nAdmin semak dan hadiah dihantar ke akaun kamu dalam 1 × 24 jam.",
        en: "How to pay:\n1. Pick a pack (or fill your cart), type your Minecraft name, press Continue.\n2. Scan the QRIS with any e-wallet or banking app and pay the EXACT amount (it has 3 unique digits).\n3. Upload a screenshot of the payment on the same page.\nThe admin checks it and your reward arrives within 1 × 24 hours." } },
    { k: ["malaysia", "ringgit", "rm", "duitnow", "tng", "touch n go", "maybank", "luar negeri", "overseas"], chip: { id: "Bayar dari Malaysia", ms: "Bayar dari Malaysia", en: "Paying from Malaysia" },
      a: { id: "Dari Malaysia bisa scan QRIS pakai aplikasi yang mendukung QR lintas negara (DuitNow ↔ QRIS), misalnya beberapa aplikasi bank Malaysia. Nominal otomatis dikonversi ke RM oleh aplikasinya. Harga RM di web adalah perkiraan. Kalau nggak bisa scan, chat admin ya.",
        ms: "Dari Malaysia boleh imbas QRIS dengan aplikasi yang menyokong QR rentas sempadan (DuitNow ↔ QRIS), contohnya sesetengah aplikasi bank Malaysia. Jumlah ditukar ke RM secara automatik. Harga RM di web ialah anggaran. Kalau tak boleh imbas, chat admin.",
        en: "From Malaysia, scan the QRIS with an app that supports cross-border QR (DuitNow ↔ QRIS), such as some Malaysian banking apps. The amount is converted to RM automatically. RM prices on the site are estimates. If it won't scan, chat with the admin." } },
    { k: ["status", "pesanan", "order", "cek", "belum masuk", "belum dapat", "kapan", "lama", "sampai", "tak masuk", "belum sampai", "not received", "where is", "track", "tracking", "pesanan saya"], chip: { id: "Cek pesanan", ms: "Semak pesanan", en: "Check my order" },
      a: { id: "Kamu bisa cek posisi pesanan pakai nama Minecraft di [[topup-selesai.html#cek|Cek pesanan]]. Pesanan dikirim paling lambat 1 × 24 jam setelah bukti bayar diupload. Hadiah masuk saat kamu online di server. Lewat 24 jam belum masuk? Chat admin dan sebutkan nomor order (EV-…).",
        ms: "Semak status pesanan dengan nama Minecraft di [[topup-selesai.html#cek|Semak pesanan]]. Pesanan dihantar dalam 1 × 24 jam selepas bukti dimuat naik. Hadiah masuk bila kamu online di server. Lebih 24 jam belum masuk? Chat admin dan sebut nombor order (EV-…).",
        en: "Check your order with your Minecraft name at [[topup-selesai.html#cek|Check order]]. Orders are sent within 1 × 24 hours after the proof is uploaded, and arrive when you're online on the server. Over 24 hours and nothing? Chat with the admin and give your order number (EV-…)." } },
    { k: ["keranjang", "cart", "troli", "lebih dari satu", "dua kali", "banyak", "sekaligus", "jumlah", "qty", "beberapa"], chip: { id: "Beli lebih dari satu", ms: "Beli lebih dari satu", en: "Buy several" },
      a: { id: "Bisa! Tekan tombol 🛒+ di kartu paket untuk masukin ke keranjang (misalnya 500 Rex dua kali). Buka Keranjang di pojok kiri bawah, atur jumlahnya, lalu Lanjut. Semua dibayar sekali dengan satu QRIS.",
        ms: "Boleh! Tekan butang 🛒+ pada kad pakej untuk masukkan ke troli (contoh 500 Rex dua kali). Buka Troli di bucu kiri bawah, ubah jumlah, kemudian Teruskan. Semua dibayar sekali dengan satu QRIS.",
        en: "Yes! Press 🛒+ on a pack to add it to your cart (e.g. 500 Rex twice). Open the Cart at the bottom left, set the quantities and Continue. Everything is paid once with a single QRIS." } },
    { k: ["redeem", "kode", "kod", "code", "tukar", "pakai kode", "/pass", "/redeem"], chip: { id: "Pakai kode", ms: "Guna kod", en: "Using a code" },
      a: { id: "Biasanya hadiah langsung masuk ke akunmu, nggak perlu kode. Kalau kamu dapat kode Battle Pass (karena Premium-mu sudah aktif), pakai di game dengan /pass redeem <kode>. Kode lain pakai /redeem <kode>.",
        ms: "Biasanya hadiah terus masuk ke akaun, tak perlu kod. Kalau dapat kod Battle Pass (sebab Premium sudah aktif), guna dalam game dengan /pass redeem <kod>. Kod lain guna /redeem <kod>.",
        en: "Rewards normally go straight to your account, no code needed. If you got a Battle Pass code (because your Premium is already active), use /pass redeem <code> in game. Other codes use /redeem <code>." } },
    { k: ["salah nama", "salah tulis", "typo", "wrong name", "ganti nama", "salah ign", "tersalah"], chip: null,
      a: { id: "Salah tulis nama? Langsung chat admin sebelum pesanan dikirim, sebutkan nomor order dan nama yang benar. Admin bakal benerin.",
        ms: "Tersalah tulis nama? Terus chat admin sebelum pesanan dihantar, sebut nombor order dan nama yang betul.",
        en: "Wrong name? Chat with the admin before the order is sent and give your order number and the correct name." }, admin: true },
    { k: ["refund", "uang kembali", "batal", "cancel", "pulang", "balik duit", "money back"], chip: null,
      a: { id: "Kode atau hadiah yang belum dipakai bisa dibicarakan dengan admin. Yang sudah masuk atau dipakai nggak bisa dikembalikan. Lengkapnya di [[refund.html|Kebijakan Refund]].",
        ms: "Kod atau hadiah yang belum digunakan boleh dibincang dengan admin. Yang sudah masuk atau digunakan tidak boleh dipulangkan. Lihat [[refund.html|Kebijakan Refund]].",
        en: "Unused codes or rewards can be discussed with the admin. Delivered or used ones can't be refunded. See the [[refund.html|Refund Policy]]." } },
    { k: ["cara masuk", "join", "ip", "alamat", "address", "install", "pasang", "mod", "versi", "version", "curseforge", "fabric", "masuk server", "main"], chip: { id: "Cara masuk server", ms: "Cara masuk server", en: "How to join" },
      a: { id: "Panduan lengkap pasang mod dan masuk server ada di [[tutorial.html|Cara masuk]].", ms: "Panduan penuh pasang mod dan masuk server ada di [[tutorial.html|Cara masuk]].", en: "The full guide to installing the mod and joining is at [[tutorial.html|How to join]]." } },
    { k: ["starfall", "star fall", "daily pass", "rex harian", "150 rex"], chip: null,
      a: { id: "Starfall (Rp110.000 / ≈RM25): setelah pembayaran dikonfirmasi kamu langsung dapat 1.000 Rex, lalu 150 Rex tiap hari kamu login selama 30 hari (sekali sehari, ganti hari jam 00:00 WIB). Total 5.500 Rex kalau login tiap hari. Hari yang nggak login nggak diganti. Beli di [[topup.html|Top up]].",
        ms: "Starfall (Rp110.000 / ≈RM25): selepas bayaran disahkan kamu terus dapat 1.000 Rex, kemudian 150 Rex setiap hari kamu log masuk selama 30 hari (sekali sehari, hari bertukar 00:00 WIB). Jumlah 5.500 Rex kalau log masuk setiap hari. Hari yang tidak log masuk tidak diganti. Beli di [[topup.html|Top up]].",
        en: "Starfall (Rp110,000 / ≈RM25): once your payment is confirmed you get 1,000 Rex right away, then 150 Rex every day you log in for 30 days (once a day, the day resets at 00:00 WIB). 5,500 Rex in total if you log in daily. Missed days aren't made up. Buy it at [[topup.html|Top up]]." } },
    { k: ["leaderboard", "ranking", "peringkat", "top spender", "papan"], chip: null,
      a: { id: "Leaderboard top up bulan ini ada di [[topup.html#leaderboard|Top up]], dihitung dari pesanan yang sudah dikonfirmasi per nama Minecraft dan mulai dari nol tiap tanggal 1.",
        ms: "Leaderboard top up bulan ini ada di [[topup.html#leaderboard|Top up]], dikira daripada pesanan yang sudah disahkan ikut nama Minecraft dan bermula semula setiap 1 haribulan.",
        en: "This month's top up leaderboard is on the [[topup.html#leaderboard|Top up]] page, counted from confirmed orders by Minecraft name and reset on the 1st of each month." } },
    { k: ["battle pass", "battlepass", "premium", "pass", "season"], chip: null,
      a: { id: "Battle Pass Premium membuka jalur Premium season ini: Astral & Rex tiap level, titel, halo, Echo Skull, dan Echo Warden Bow. Semuanya tampilan, nggak nambah kekuatan. Harganya di [[topup.html|Top up]].",
        ms: "Battle Pass Premium membuka laluan Premium musim ini: Astral & Rex setiap level, gelaran, halo, Echo Skull dan Echo Warden Bow. Semua rupa sahaja. Harga di [[topup.html|Top up]].",
        en: "Premium Battle Pass unlocks this season's Premium track: Astral & Rex every level, a title, halo, Echo Skull and Echo Warden Bow. Cosmetic only. Price at [[topup.html|Top up]]." } },
    { k: ["rex", "mata uang", "currency", "wish", "gacha"], chip: null,
      a: { id: "Rex adalah mata uang di game Evanthe, dipakai buat wish (gacha) dan toko. Paket besar dapat bonus Rex lebih banyak.", ms: "Rex ialah mata wang dalam game Evanthe, untuk wish (gacha) dan kedai. Pakej besar dapat bonus lebih.", en: "Rex is Evanthe's in-game currency for wishes (gacha) and the shop. Bigger packs give more bonus Rex." } },
    { k: ["halo", "hai", "hi", "hello", "hey", "pagi", "siang", "malam", "assalamualaikum", "p"], chip: null, exact: true,
      a: { id: "Halo juga! Ada yang bisa aku bantu? 😊", ms: "Hai! Ada apa yang boleh saya bantu? 😊", en: "Hi there! How can I help? 😊" } },
    { k: ["terima kasih", "makasih", "thanks", "thank you", "tq", "terima kasih banyak", "thx"], chip: null,
      a: { id: "Sama-sama! Selamat main di Evanthe ✽", ms: "Sama-sama! Selamat bermain di Evanthe ✽", en: "You're welcome! Have fun on Evanthe ✽" } },
    { k: ["admin", "cs", "customer service", "manusia", "orang", "human", "operator", "owner"], chip: null,
      a: { id: "Siap, kamu bisa chat langsung dengan admin di bawah.", ms: "Baik, kamu boleh chat terus dengan admin di bawah.", en: "Sure, you can chat with the admin below." }, admin: true }
  ];
  function norm(s){ return " " + s.toLowerCase().replace(/[^a-z0-9\/ ]+/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function answer(q){
    var n = norm(q), best = null, score = 0;
    KB.forEach(function(e){
      var sc = 0;
      e.k.forEach(function(k){
        var kk = norm(k);
        if (e.exact ? n === kk : n.indexOf(kk) >= 0) sc += kk.length > 6 ? 2 : 1;
      });
      if (sc > score) { score = sc; best = e; }
    });
    return best;
  }
  /* teks bot: [[url|label]] jadi link, baris baru jadi <br> */
  function fmt(t){
    return esc(t).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, function(_, u, l){ return '<a href="' + ROOT + u + '">' + l + '</a>'; }).replace(/\n/g, "<br>");
  }
  /* ---------- tampilan ---------- */
  var css = document.createElement("style");
  css.textContent =
  ".evc-pill{position:fixed;right:18px;bottom:calc(env(safe-area-inset-bottom) + 30px);z-index:990;display:grid;place-items:center;width:58px;height:58px;border:0;border-radius:50%;" +
  "padding:0;background:#f07fb2;color:#fff;font:600 15px/1 'Roboto Flex',system-ui,sans-serif;box-shadow:0 10px 24px rgba(240,127,178,.45),inset 0 -3px 0 rgba(0,0,0,.08);cursor:pointer;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}" +
  ".evc-pill:hover{transform:translateY(-3px) scale(1.05)}.evc-pill:active{transform:scale(.92)}.evc-pill i{display:grid;place-items:center;font-style:normal}.evc-pill i svg{width:27px;height:27px}.evc-pill .lbl{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
  ".evc-pill .dot{position:absolute;top:-3px;right:-3px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#e0679b;color:#fff;font-size:12px;display:grid;place-items:center}" +
  ".evc{position:fixed;right:18px;bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:1000;width:370px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100dvh - 40px);" +
  "background:#fffafd;border-radius:26px;box-shadow:0 0 0 2px #3b2444,8px 8px 0 2px #b99cf0,0 20px 50px rgba(59,36,68,.3);display:flex;flex-direction:column;overflow:hidden;" +
  "font:15px/1.45 'Roboto Flex',system-ui,sans-serif;color:#3b2444;transform-origin:bottom right;animation:evcIn .22s ease}" +
  "@keyframes evcIn{from{opacity:0;transform:scale(.92) translateY(10px)}to{opacity:1;transform:none}}" +
  ".evc header{display:flex;align-items:center;gap:10px;padding:14px 14px 12px;border-bottom:1px solid #f4d8e8;background:#fff}" +
  ".evc header img{width:36px;height:36px}.evc header b{display:block;font-size:16px}.evc header small{color:#7b5e86;font-size:12.5px}" +
  ".evc header .x{margin-left:auto;border:0;background:#fdeef6;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer;color:#3b2444}" +
  ".evc .msgs{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}" +
  ".evc .m{max-width:85%;padding:9px 12px;border-radius:18px;word-wrap:break-word;white-space:normal}" +
  ".evc .m.bot,.evc .m.admin{background:#fff;border:1px solid #f4d8e8;border-bottom-left-radius:6px;align-self:flex-start}" +
  ".evc .m.admin{border-color:#6cc4a1;background:#f3f8ec}.evc .m.admin small{display:block;color:#3f8a72;font-weight:700;font-size:12px;margin-bottom:2px}" +
  ".evc .m.user{background:#3b2444;color:#fffafd;border-bottom-right-radius:6px;align-self:flex-end;white-space:pre-wrap}" +
  ".evc .m.sys{align-self:center;background:transparent;color:#7b5e86;font-size:13px;text-align:center;padding:2px 8px}" +
  ".evc .m a{color:#e0679b;font-weight:650}" +
  ".evc .chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}" +
  ".evc .chips button{border:1px solid #3b2444;background:#fff;border-radius:999px;padding:6px 11px;font:inherit;font-size:13.5px;cursor:pointer;color:#3b2444}" +
  ".evc .chips button.hot{background:#f07fb2;border-color:#f07fb2;color:#fff;font-weight:650}" +
  ".evc form{display:flex;gap:8px;padding:10px 12px calc(env(safe-area-inset-bottom) + 12px);border-top:1px solid #f4d8e8;background:#fff;flex-wrap:wrap}" +
  ".evc form input{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 13px;border:1px solid #f4d8e8;border-radius:999px;background:#fffafd;color:#3b2444}" +
  ".evc form .nick{flex-basis:100%;border-radius:12px;font-size:14px;padding:8px 12px}" +
  ".evc form button{border:0;border-radius:999px;background:#f07fb2;color:#fff;font:inherit;font-weight:700;padding:0 16px;cursor:pointer}" +
  ".evc form button:disabled{opacity:.5}" +
  "@media(max-width:520px){.evc{right:0;left:0;bottom:0;width:100%;max-width:none;height:min(88dvh,640px);border-radius:24px 24px 0 0;box-shadow:0 -10px 40px rgba(59,36,68,.3)}}";
  document.head.appendChild(css);

  var store = {}; try { store = JSON.parse(localStorage.getItem("evChat") || "{}") || {}; } catch(e){}
  function save(){ localStorage.setItem("evChat", JSON.stringify(store)); }
  var hist = store.hist || [];   // riwayat dengan bot (untuk konteks admin)
  var mode = store.chat ? "admin" : "bot", panel = null, pollT = null, unread = 0;

  var pill = document.createElement("button");
  pill.type = "button"; pill.className = "evc-pill"; pill.setAttribute("aria-haspopup", "dialog");
  pill.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01"/></svg></i><span class="lbl"></span><span class="dot" hidden></span>';
  document.body.appendChild(pill);
  function pillTxt(){ pill.querySelector("span").textContent = L(T.pill); pill.setAttribute("aria-label", L(T.pill)); pill.title = L(T.pill); var d = pill.querySelector(".dot"); d.hidden = !unread; d.textContent = unread; }
  pillTxt();
  pill.onclick = openPanel;

  function supa(){
    if (window.SUPA) return Promise.resolve(window.SUPA);
    return new Promise(function(ok, no){
      var s = document.createElement("script"); s.src = ROOT + "assets/supa.js?v=1211f";
      s.onload = function(){ ok(window.SUPA); }; s.onerror = no; document.head.appendChild(s);
    });
  }
  function add(cls, html){
    if (!panel) return;
    var box = panel.querySelector(".msgs"), d = document.createElement("div");
    d.className = "m " + cls; d.innerHTML = html; box.appendChild(d); box.scrollTop = box.scrollHeight;
  }
  function chips(list){
    if (!panel) return;
    var c = panel.querySelector(".chips"); c.innerHTML = "";
    list.forEach(function(x){
      var b = document.createElement("button"); b.type = "button"; b.textContent = x.t; if (x.hot) b.className = "hot";
      b.onclick = x.f; c.appendChild(b);
    });
  }
  function botChips(){
    var l = KB.filter(function(e){ return e.chip; }).slice(0, 5).map(function(e){ return { t: L(e.chip), f: function(){ ask(L(e.chip)); } }; });
    l.push({ t: L(T.toAdmin), hot: true, f: toAdmin });
    chips(l);
  }
  function ask(q){
    add("user", esc(q)); hist.push({ from: "user", text: q });
    var e = answer(q);
    setTimeout(function(){
      var t = e ? (typeof e.a === "function" ? e.a() : L(e.a)) : L(T.miss);
      add("bot", fmt(t)); hist.push({ from: "bot", text: t.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1") });
      store.hist = hist.slice(-12); save();
      if (!e || e.admin) chips([{ t: L(T.toAdmin), hot: true, f: toAdmin }].concat(waChip()));
      else botChips();
    }, 350);
  }
  function waNum(){ var n = (window.KONTAK && KONTAK.telepon) || ""; return n.replace(/[^0-9]/g, "").replace(/^0/, "62"); }
  function waChip(){ var n = waNum(); return n ? [{ t: L(T.wa), f: function(){ window.open("https://wa.me/" + n, "_blank", "noopener"); } }] : []; }
  function toAdmin(){
    mode = "admin"; buildForm();
    add("sys", esc(L(T.adminIntro)));
    chips([{ t: L(T.back), f: function(){ if (!store.chat) { mode = "bot"; buildForm(); botChips(); } } }].concat(waChip()));
    panel.querySelector("form input:not(.nick)").focus();
  }
  function buildForm(){
    var f = panel.querySelector("form"), admin = mode === "admin";
    f.innerHTML = (admin && !store.chat ? '<input class="nick" maxlength="16" autocomplete="off" autocapitalize="none" placeholder="' + esc(L(T.nick)) + '" value="' + esc(store.nick || "") + '">' : "") +
      '<input maxlength="1000" autocomplete="off" placeholder="' + esc(L(admin ? T.phAdmin : T.ph)) + '" aria-label="' + esc(L(T.ph)) + '"><button type="submit">' + esc(L(T.send)) + '</button>';
  }
  function err(e){ add("sys", esc(L(e && e.status === 429 ? T.many : T.fail))); }
  function onSubmit(ev){
    ev.preventDefault();
    var f = panel.querySelector("form"), inp = f.querySelector("input:not(.nick)"), t = inp.value.trim();
    if (!t) return;
    if (mode === "bot") { inp.value = ""; return ask(t); }
    var btn = f.querySelector("button"); btn.disabled = true;
    supa().then(function(S){
      if (!store.chat) {
        var nk = (f.querySelector(".nick") || {}).value || "";
        nk = nk.trim(); if (nk) store.nick = nk;
        return S.call("chat_start", { text: t, nick: nk, history: hist }).then(function(j){
          store.chat = j.chat; store.claim = j.claim; store.last = 0; save();
          inp.value = ""; panel.querySelector(".msgs").innerHTML = ""; buildForm(); chips(waChip());
          add("sys", esc(L(T.sent))); poll();
        });
      }
      return S.call("chat_send", { chat: store.chat, claim: store.claim, text: t }).then(function(){ inp.value = ""; poll(); });
    }).catch(function(e){
      if (e && e.status === 404) { delete store.chat; delete store.claim; save(); mode = "admin"; buildForm(); }
      err(e);
    }).then(function(){ var b = panel && panel.querySelector("form button"); if (b) b.disabled = false; });
  }
  /* ambil pesan baru dari admin */
  function poll(){
    clearTimeout(pollT);
    if (!store.chat) return;
    supa().then(function(S){ return S.call("chat_poll", { chat: store.chat, claim: store.claim, after: store.last || 0 }, 12000); }).then(function(j){
      (j.msgs || []).forEach(function(m){
        store.last = Math.max(store.last || 0, m.id);
        if (!panel) { if (m.sender === "admin") unread++; return; }
        if (m.sender === "user") add("user", esc(m.body));
        else if (m.sender === "admin") add("admin", "<small>" + esc(L(T.admin)) + "</small>" + esc(m.body).replace(/\n/g, "<br>"));
        else add("bot", fmt(m.body));
      });
      save(); pillTxt();
    }).catch(function(e){ if (e && e.status === 404) { delete store.chat; delete store.claim; store.last = 0; save(); } })
      .then(function(){ if (store.chat) pollT = setTimeout(poll, panel && !document.hidden ? 4000 : 30000); });
  }
  function openPanel(){
    if (panel) return;
    unread = 0; pillTxt(); pill.hidden = true;
    panel = document.createElement("section");
    panel.className = "evc"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", L(T.title));
    panel.innerHTML = '<header><img src="' + ROOT + 'assets/logo.svg?v=1215a" alt=""><div><b>' + esc(L(T.title)) + '</b><small>' + esc(L(T.sub)) + '</small></div>' +
      '<button type="button" class="x" aria-label="Tutup">×</button></header><div class="msgs" aria-live="polite"></div><div class="chips"></div><form></form>';
    document.body.appendChild(panel);
    panel.querySelector(".x").onclick = closePanel;
    panel.querySelector("form").addEventListener("submit", onSubmit);
    buildForm();
    if (store.chat) {
      store.last = 0;   // tampilkan ulang seluruh percakapan
      add("sys", esc(L(T.adminIntro))); chips(waChip()); poll();
    } else {
      add("bot", fmt(L(T.hello))); botChips();
    }
  }
  function closePanel(){ if (!panel) return; panel.remove(); panel = null; pill.hidden = false; if (store.chat) poll(); }
  document.addEventListener("keydown", function(e){ if (e.key === "Escape" && panel) closePanel(); });
  if (window.EV && EV.onLang) EV.onLang(function(){ pillTxt(); });
  if (store.chat) { pollT = setTimeout(poll, 1500); }
  window.EvChat = { open: openPanel, answer: answer };
})();
