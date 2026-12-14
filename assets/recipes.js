/* =====================================================================
   Buku Resep (recipes.html)
   Data : recipes.json (diekspor dari mod: tabel resep yang sama dengan /guide di game)
   Ikon : img/food/<icon>.png (16×16, ikon makanan & minuman mod). Bahan vanilla tampil sebagai teks.
   ===================================================================== */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var lang = function () { return window.EV ? window.EV.lang() : "en"; };

  var KIT = "#ffb27a", DRINK = "#93c8ff", SWEET = "#ffa6c9", PREP = "#86dcc0";
  /* alat: [warna, grup, nama ms/id/en, cara pakai ms/id/en] */
  var TOOLS = {
    kettle:       [DRINK, "drink", ["Cerek", "Teko", "Kettle"],
      ["Di atas dapur: isi air, masukkan 1 bahan, tunggu, tuang 4 cawan dengan botol kaca.", "Di atas kompor: isi air, masukkan 1 bahan, tunggu, tuang 4 cangkir pakai botol kaca.", "On a stove: add water, then 1 ingredient, wait, pour 4 cups with glass bottles."]],
    espresso:     [DRINK, "drink", ["Mesin Espresso", "Mesin Espresso", "Espresso Machine"],
      ["Masukkan bahan, sneak + klik kanan, tuang 3 cawan dengan botol kaca.", "Masukkan bahan, sneak + klik kanan, tuang 3 cangkir pakai botol kaca.", "Put the ingredients in, sneak + right-click, pour 3 cups with glass bottles."]],
    blender:      [DRINK, "drink", ["Pengisar", "Blender", "Blender"],
      ["Masukkan bahan, sneak + klik kanan, tuang 3 gelas dengan botol kaca. (Juga Fruit Press & Shaker.)", "Masukkan bahan, sneak + klik kanan, tuang 3 gelas pakai botol kaca. (Juga Fruit Press & Shaker.)", "Put the ingredients in, sneak + right-click, pour 3 glasses with glass bottles. (Fruit Press & Shaker too.)"]],
    mixer_oven:   [SWEET, "sweet", ["Pengadun → Ketuhar", "Mixer → Oven", "Mixer → Oven"],
      ["Adun di mixer jadi doh mentah, kemudian bakar di ketuhar (15 s).", "Aduk di mixer jadi adonan mentah, lalu panggang di oven (15 detik).", "Mix into raw dough, then bake it in the oven (15 s)."]],
    mixer_pan:    [SWEET, "sweet", ["Pengadun → Kuali", "Mixer → Wajan", "Mixer → Pan"],
      ["Adun jadi adunan, kemudian masak di kuali atau periuk di atas dapur.", "Aduk jadi adonan, lalu masak di wajan atau panci di atas kompor.", "Mix into batter, then cook it in a pan or pot on a stove."]],
    mixer:        [SWEET, "sweet", ["Pengadun (terus siap)", "Mixer (langsung jadi)", "Mixer (ready at once)"],
      ["Sneak + klik kanan, hasilnya terus siap.", "Sneak + klik kanan, hasilnya langsung jadi.", "Sneak + right-click: it is ready at once."]],
    freezer:      [SWEET, "sweet", ["Peti Sejuk Gelato", "Freezer Gelato", "Gelato Freezer"],
      ["Masukkan bahan, sneak + klik kanan, tunggu 15 s sehingga beku.", "Masukkan bahan, sneak + klik kanan, tunggu 15 detik sampai beku.", "Put the ingredients in, sneak + right-click, wait 15 s until it freezes."]],
    pan:          [PREP, "prep", ["Kuali & periuk", "Wajan & panci", "Pan & pot"],
      ["Di atas dapur: masukkan bahan, tunggu 10 s, ambil dengan tangan kosong.", "Di atas kompor: masukkan bahan, tunggu 10 detik, ambil dengan tangan kosong.", "On a stove: put it in, wait 10 s, take it out with an empty hand."]],
    grinder:      [PREP, "prep", ["Pengisar daging", "Penggiling", "Grinder"],
      ["Masukkan bahan, sneak + klik kanan untuk memutar engkol.", "Masukkan bahan, sneak + klik kanan untuk memutar engkol.", "Put it in, sneak + right-click to turn the crank."]],
    cutting_board:[PREP, "prep", ["Papan pemotong", "Talenan", "Cutting board"],
      ["Letak makanan, kemudian klik kanan dengan Pisau Dapur.", "Taruh makanan, lalu klik kanan pakai Pisau Dapur.", "Put food on it, then right-click with a Kitchen Knife."]]
  };
  var ORDER = ["kettle", "espresso", "blender", "mixer_oven", "mixer_pan", "mixer", "freezer", "pan", "grinder", "cutting_board"];
  var L = {
    ms: {all: "Semua", count: function (n) { return n + " resipi"; }, none: "Tiada resipi yang sepadan.", made: "Dibuat di", gives: "dapat", eff: "Kesan"},
    id: {all: "Semua", count: function (n) { return n + " resep"; }, none: "Nggak ada resep yang cocok.", made: "Dibuat di", gives: "dapat", eff: "Efek"},
    en: {all: "All", count: function (n) { return n + " recipes"; }, none: "No recipe matches.", made: "Made in", gives: "makes", eff: "Effect"}
  };
  var li = function () { var l = lang(); return l === "ms" ? 0 : l === "id" ? 1 : 2; };
  var tx = function () { return L[lang()] || L.en; };

  var ALL = [], tool = "", stars = 0, q = "";

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function icon(it, big) {
    var w = el("span", "rc-it" + (it.icon ? " has-ic" : "") + (big ? " is-big" : ""));
    if (it.icon) {
      var i = new Image(); i.src = "img/food/" + it.icon + ".png"; i.alt = ""; i.width = i.height = big ? 48 : 24; i.loading = "lazy";
      w.appendChild(i);
      w.title = it.name;
      if (!big) w.appendChild(el("span", "rc-txt", it.name));
    } else w.appendChild(el("span", "rc-txt", it.name));
    return w;
  }

  /* bahan yang sama berturut-turut digabung: Wheat ×2 */
  function grouped(list) {
    var out = [];
    list.forEach(function (it) {
      var last = out[out.length - 1];
      if (last && last.it.id === it.id) last.n++; else out.push({it: it, n: 1});
    });
    return out;
  }

  function card(r) {
    var c = el("article", "rc-card");
    c.style.setProperty("--tc", TOOLS[r.tool][0]);
    c.setAttribute("data-out", r.out.id);
    var top = el("div", "rc-top");
    top.appendChild(el("span", "fc-tag", TOOLS[r.tool][2][li()]));
    top.appendChild(el("span", "fc-dstars", "★".repeat(r.stars)));
    c.appendChild(top);
    var out = el("div", "rc-out");
    out.appendChild(icon(r.out, true));
    var nm = el("div", "rc-name");
    nm.appendChild(el("b", null, r.out.name));
    if (r.out.count) nm.appendChild(el("span", "rc-n", "×" + r.out.count));
    if (r.effect) nm.appendChild(el("span", "rc-eff", r.effect));
    out.appendChild(nm);
    c.appendChild(out);
    var ins = el("div", "rc-in");
    grouped(r.in).forEach(function (g, i) {
      if (i) ins.appendChild(el("span", "rc-plus", "+"));
      var b;
      var src = g.it.icon && ALL.some(function (x) { return x.out.id === g.it.id; });
      if (src) {
        b = el("button", "rc-ing");
        b.type = "button";
        b.addEventListener("click", function () { jump(g.it.id); });
      } else b = el("span", "rc-ing");
      b.appendChild(icon(g.it, false));
      if (g.n > 1) b.appendChild(el("span", "rc-n", "×" + g.n));
      ins.appendChild(b);
    });
    c.appendChild(ins);
    return c;
  }

  function jump(id) {
    tool = ""; stars = 0; q = ""; $("rcQ").value = "";
    render();
    var t = document.querySelector('.rc-card[data-out="' + id + '"]');
    if (!t) return;
    t.scrollIntoView({behavior: "smooth", block: "center"});
    t.classList.remove("is-hit"); void t.offsetWidth; t.classList.add("is-hit");
  }

  function chips() {
    var n = {}; ALL.forEach(function (r) { n[r.tool] = (n[r.tool] || 0) + 1; });
    var box = $("rcTools"); box.innerHTML = "";
    [""].concat(ORDER).forEach(function (k) {
      if (k && !n[k]) return;
      var b = el("button", "fc-chip" + (k ? " has-c" : ""));
      b.type = "button";
      if (k) b.style.setProperty("--tc", TOOLS[k][0]);
      b.appendChild(el("span", null, k ? TOOLS[k][2][li()] : tx().all));
      b.appendChild(el("i", null, String(k ? n[k] : ALL.length)));
      b.setAttribute("aria-pressed", tool === k);
      b.addEventListener("click", function () { tool = k; render(); });
      box.appendChild(b);
    });
    var sb = $("rcStars"); sb.innerHTML = "";
    [0, 1, 2, 3, 4].forEach(function (s) {
      var c = ALL.filter(function (r) { return r.stars === s; }).length;
      if (s && !c) return;
      var b = el("button", "fc-chip", s ? "★".repeat(s) : tx().all);
      b.type = "button";
      b.setAttribute("aria-pressed", stars === s);
      b.addEventListener("click", function () { stars = s; render(); });
      sb.appendChild(b);
    });
  }

  function render() {
    chips();
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = ALL.filter(function (r) {
      if (tool && r.tool !== tool) return false;
      if (stars && r.stars !== stars) return false;
      if (!words.length) return true;
      var hay = (r.out.name + " " + r.in.map(function (i) { return i.name; }).join(" ") + " " + TOOLS[r.tool][2].join(" ") + " " + (r.effect || "")).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    $("rcCount").textContent = tx().count(shown.length);
    var list = $("rcList"); list.innerHTML = "";
    if (!shown.length) { list.appendChild(el("p", "fc-empty", tx().none)); return; }
    ORDER.forEach(function (k) {
      var rs = shown.filter(function (r) { return r.tool === k; });
      if (!rs.length) return;
      var sec = el("section", "fc-sec");
      var head = el("div", "fc-head");
      var h = el("h2", "fc-h2");
      h.appendChild(el("span", null, TOOLS[k][2][li()]));
      h.appendChild(el("span", "fc-n", String(rs.length)));
      head.appendChild(h);
      head.appendChild(el("p", "rc-how", TOOLS[k][3][li()]));
      sec.appendChild(head);
      var grid = el("div", "rc-grid");
      rs.forEach(function (r) { grid.appendChild(card(r)); });
      sec.appendChild(grid);
      list.appendChild(sec);
    });
  }

  function stats() {
    var set = function (k, v) { var b = document.querySelector('#rcStats [data-s="' + k + '"]'); if (b) b.textContent = v; };
    set("all", ALL.length);
    set("drinks", ALL.filter(function (r) { return TOOLS[r.tool][1] === "drink"; }).length);
    set("sweet", ALL.filter(function (r) { return TOOLS[r.tool][1] === "sweet"; }).length);
    set("tools", ORDER.length);
  }

  $("rcQ").addEventListener("input", function () { q = this.value; render(); });

  fetch("recipes.json?v=1214a").then(function (r) { return r.json(); }).then(function (j) {
    ALL = j.recipes.filter(function (r) { return TOOLS[r.tool]; });
    stats(); render();
    if (window.EV) window.EV.onLang(function () { render(); });
  }).catch(function () {
    $("rcList").innerHTML = "";
    $("rcList").appendChild(el("p", "fc-empty", "Could not load the recipes. Please refresh the page."));
  });
})();
