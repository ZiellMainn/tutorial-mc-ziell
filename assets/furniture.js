/* =====================================================================
   FURNITURE CATALOG  (halaman furniture.html)
   Data   : furniture-catalog.json (satu entri per furnitur, lihat README.md)
   Gambar : img/furniture/<id>.webp  (dibuat dengan tools/furniture-render)
   Tambah furnitur baru = tambah entri di JSON + taruh gambarnya. Halaman ini
   otomatis menghitung jumlah, koleksi, filter dan tag.
   ===================================================================== */
(function(){
  "use strict";

  /* tag per jenis interaksi: [label, warna, penjelasan singkat] */
  var KIT = "#ffb27a";
  var TAGS = {
    seat:   ["SIT",      "#ffa6c9", "Right-click to sit"],
    bed:    ["LIE DOWN", "#ffa6c9", "Lie down, sets your spawn"],
    lamp:   ["LIGHT",    "#ffd45c", "Turn the light on / off"],
    door:   ["OPEN",     "#c3b0ff", "Open / close, stores items"],
    deco:   ["DISPLAY",  "#86dcc0", "Put items on it"],
    sink:   ["TAP",      "#93c8ff", "Turn the tap, fill bottles"],
    stove:  ["STOVE",    KIT,       "Put a pot, pan or kettle on top"],
    cook:   ["COOK",     KIT,       "Put on a stove, add raw food"],
    kettle: ["KETTLE",   KIT,       "Brew on a stove"],
    chop:   ["CHOP",     KIT,       "Chop with a Kitchen Knife"],
    blend:  ["BLEND",    KIT,       "Blend fruit into drinks"],
    bake:   ["BAKE",     KIT,       "Bake raw dough"],
    mix:    ["MIX",      KIT,       "Mix up to 5 ingredients"],
    grind:  ["GRIND",    KIT,       "Grind raw meat"],
    eat:    ["EAT",      "#ff9a9a", "Right-click to eat"],
    drink:  ["DRINK",    "#ff9a9a", "Right-click to drink"],
    sound:  ["SOUND",    "#9ad8ee", "Plays a sound"]
  };
  var OTHER_TAG = ["USE", "#d9c8f5", "Right-click to use"];   /* jenis baru yang belum ada di daftar */
  var PLACE = { floor: "Floor", wall: "Wall", ceiling: "Ceiling" };
  /* urutan koleksi di halaman (category.key). Key yang tidak ada di sini tampil paling akhir. */
  var ORDER = ["classic_big", "classic_small", "house_lamps", "living", "storage",
               "kitchen", "country_kitchen", "tavern_bar", "flower_shop", "secret_garden",
               "set_pink", "set_lilac", "set_mint", "set_sky", "set_butter", "set_red",
               "winter", "winter_kitchen"];

  var $ = function(id){ return document.getElementById(id); };
  var el = function(tag, cls, text){
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  };
  var en = function(v){ return v == null ? "" : (typeof v === "string" ? v : (v.en || v.id || "")); };
  var noBrand = function(s){ return String(s || "").replace(/ziell/gi, "Evanthe"); };

  var ALL = [], BYID = {}, FAM = {}, CATS = [], CATNAME = {};
  var state = { q: "", cat: "all", tag: "all", place: "all" };

  function tagOf(f){
    if (!f.interactive || !f.interaction) return null;
    var t = f.interaction.type;
    return TAGS[t] ? { key: t, d: TAGS[t] } : { key: t, d: OTHER_TAG };
  }
  function stars(n){ return "★".repeat(Math.max(0, n || 0)); }
  function sizeTxt(s){ return s ? (s.x + "×" + s.y + "×" + s.z) : "1×1×1"; }
  function getTxt(g){
    g = noBrand(en(g));
    return g.replace(/^Gacha furnitur/i, "Furniture gacha") || "—";
  }
  function catLabel(c){ return noBrand(en(c)); }

  function img(f, cls){
    var box = el("div", cls);
    var i = new Image();
    i.loading = "lazy"; i.decoding = "async"; i.alt = "";
    i.width = 256; i.height = 256;
    i.src = "img/furniture/" + encodeURIComponent(f.id) + ".webp";
    i.onerror = function(){ i.remove(); box.appendChild(el("span", "fc-noimg", "?")); };
    box.appendChild(i);
    return box;
  }

  /* ---------- kartu ---------- */
  function card(f){
    var t = tagOf(f);
    var b = el("button", "fc-card" + (t ? " is-int" : ""));
    b.type = "button";
    b.setAttribute("data-id", f.id);
    if (t) b.style.setProperty("--tc", t.d[1]);
    var art = img(f, "fc-art");
    if (t) art.appendChild(el("span", "fc-tag", t.d[0]));
    art.appendChild(el("span", "fc-stars", stars(f.stars)));
    if (f.season) art.appendChild(el("span", "fc-season", "❄"));
    b.appendChild(art);
    b.appendChild(el("span", "fc-name", noBrand(en(f.name))));
    b.appendChild(el("span", "fc-meta", sizeTxt(f.size) + " · " + (PLACE[f.placement] || f.placement || "")));
    b.setAttribute("aria-label", noBrand(en(f.name)) + (t ? ", " + t.d[0].toLowerCase() : ", decoration"));
    b.addEventListener("click", function(){ openItem(f.id, true); });
    return b;
  }

  /* ---------- filter ---------- */
  function match(f){
    if (state.cat !== "all" && f._cat !== state.cat) return false;
    if (state.place !== "all" && f.placement !== state.place) return false;
    if (state.tag === "int" && !tagOf(f)) return false;
    if (state.tag === "none" && tagOf(f)) return false;
    if (state.tag !== "all" && state.tag !== "int" && state.tag !== "none") {
      var t = tagOf(f); if (!t || t.key !== state.tag) return false;
    }
    if (state.q) {
      var hay = (en(f.name) + " " + f.id + " " + catLabel(f.category) + " " + (f.color || "") + " " + ((tagOf(f) || {d:[""]}).d[0])).toLowerCase();
      var words = state.q.split(/\s+/);
      for (var i = 0; i < words.length; i++) if (words[i] && hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }

  function render(){
    var list = $("fcList"); list.innerHTML = "";
    var shown = 0;
    CATS.forEach(function(c){
      var items = ALL.filter(function(f){ return f._cat === c && match(f); });
      if (!items.length) return;
      shown += items.length;
      var sec = el("section", "fc-sec");
      var h = el("h2", "fc-h2");
      h.appendChild(document.createTextNode(CATNAME[c]));
      h.appendChild(el("small", null, items.length + (items.length === 1 ? " piece" : " pieces")));
      sec.appendChild(h);
      var grid = el("div", "fc-grid");
      items.forEach(function(f){ grid.appendChild(card(f)); });
      sec.appendChild(grid);
      list.appendChild(sec);
    });
    $("fcCount").textContent = shown === ALL.length ? "Showing all " + shown + " pieces"
      : "Showing " + shown + " of " + ALL.length + " pieces";
    if (!shown) list.appendChild(el("p", "fc-empty", "No furniture matches. Try another word or filter."));
  }

  function chip(parent, label, val, key, count, color){
    var b = el("button", "fc-chip");
    b.type = "button";
    b.setAttribute("data-v", val);
    if (color) { b.style.setProperty("--tc", color); b.classList.add("has-c"); }
    b.appendChild(el("span", null, label));
    if (count !== undefined) b.appendChild(el("i", null, String(count)));
    b.addEventListener("click", function(){
      state[key] = val;
      parent.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed", x === b); });
      render();
    });
    b.setAttribute("aria-pressed", state[key] === val);
    parent.appendChild(b);
    return b;
  }

  function buildFilters(){
    var cats = $("fcCats");
    chip(cats, "All", "all", "cat", ALL.length);
    CATS.forEach(function(c){
      chip(cats, CATNAME[c], c, "cat", ALL.filter(function(f){ return f._cat === c; }).length);
    });

    var tags = $("fcTags");
    var nInt = ALL.filter(tagOf).length;
    chip(tags, "All", "all", "tag", ALL.length);
    chip(tags, "Usable", "int", "tag", nInt);
    var seen = {};
    ALL.forEach(function(f){ var t = tagOf(f); if (t) seen[t.key] = (seen[t.key] || 0) + 1; });
    Object.keys(TAGS).concat(Object.keys(seen).filter(function(k){ return !TAGS[k]; })).forEach(function(k){
      if (!seen[k]) return;
      var d = TAGS[k] || OTHER_TAG;
      chip(tags, d[0], k, "tag", seen[k], d[1]).title = d[2];
    });
    chip(tags, "Decoration only", "none", "tag", ALL.length - nInt);

    var pl = $("fcPlace");
    chip(pl, "Any spot", "all", "place");
    ["floor", "wall", "ceiling"].forEach(function(p){
      var n = ALL.filter(function(f){ return f.placement === p; }).length;
      if (n) chip(pl, PLACE[p], p, "place", n);
    });

    var timer;
    $("fcQ").addEventListener("input", function(e){
      clearTimeout(timer);
      timer = setTimeout(function(){ state.q = e.target.value.trim().toLowerCase(); render(); }, 120);
    });
  }

  /* ---------- detail ---------- */
  function row(dl, k, v){ if (!v) return; dl.appendChild(el("dt", null, k)); dl.appendChild(el("dd", null, v)); }

  function openItem(id, push){
    var f = BYID[id]; if (!f) return;
    var dlg = $("fcDlg"), t = tagOf(f);
    dlg.style.setProperty("--tc", t ? t.d[1] : "var(--line)");
    dlg.classList.toggle("is-int", !!t);
    var art = $("fcDArt"); art.innerHTML = ""; art.appendChild(img(f, "fc-dimg"));
    var top = $("fcDTop"); top.innerHTML = "";
    if (t) top.appendChild(el("span", "fc-tag", t.d[0]));
    else top.appendChild(el("span", "fc-tag is-deco", "DECORATION"));
    top.appendChild(el("span", "fc-dstars", stars(f.stars)));
    $("fcDName").textContent = noBrand(en(f.name));
    $("fcDId").textContent = f.id;
    var how = t ? en(f.interaction.how) || t.d[2] : "Decoration only. Place it and enjoy the look.";
    $("fcDHow").textContent = how;
    var dl = $("fcDL"); dl.innerHTML = "";
    row(dl, "Collection", CATNAME[f._cat]);
    row(dl, "Rarity", f.stars ? f.stars + "★" : "");
    row(dl, "Size", sizeTxt(f.size) + " blocks (W×H×D)");
    row(dl, "Placed on", PLACE[f.placement] || f.placement);
    if (f.interaction && f.interaction.slots > 0) row(dl, "Holds", f.interaction.slots + (f.interaction.slots === 1 ? " item" : " items"));
    if (f.season) row(dl, "Season", f.season.charAt(0).toUpperCase() + f.season.slice(1));
    row(dl, "How to get", getTxt(f.get));

    var vars = $("fcVars"); vars.innerHTML = "";
    var fam = FAM[f.family] || [];
    if (fam.length > 1) {
      vars.appendChild(el("p", "fc-vlbl", fam.length + " colors"));
      var wrap = el("div", "fc-vgrid");
      fam.forEach(function(v){
        var b = el("button", "fc-v");
        b.type = "button";
        b.title = noBrand(en(v.name));
        b.setAttribute("aria-label", noBrand(en(v.name)));
        if (v.id === f.id) b.setAttribute("aria-current", "true");
        b.appendChild(img(v, "fc-vimg"));
        b.addEventListener("click", function(){ openItem(v.id, true); });
        wrap.appendChild(b);
      });
      vars.appendChild(wrap);
    }
    if (push && location.hash !== "#" + f.id) history.replaceState(null, "", "#" + f.id);
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); }
  }

  function closeDlg(){
    var dlg = $("fcDlg");
    if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  }

  function init(data){
    ALL = (data.furniture || []).slice();
    ALL.forEach(function(f){
      f._cat = (f.category && f.category.key) || "other";
      if (!CATNAME[f._cat]) { CATNAME[f._cat] = f.category ? catLabel(f.category) : "Other"; CATS.push(f._cat); }
      BYID[f.id] = f;
      var fk = f.family || f.id;
      (FAM[fk] = FAM[fk] || []).push(f);
    });
    var rank = function(c){ var i = ORDER.indexOf(c); return i < 0 ? 999 + CATS.indexOf(c) : i; };
    CATS.sort(function(a, b){ return rank(a) - rank(b); });
    var s = { total: ALL.length, inter: ALL.filter(tagOf).length, cats: CATS.length, fams: Object.keys(FAM).length };
    document.querySelectorAll("#fcStats [data-s]").forEach(function(b){ b.textContent = s[b.getAttribute("data-s")]; });
    if (data.common) {
      if (data.common.place) $("fcPlaceTxt").textContent = en(data.common.place);
      if (data.common.pick_up) $("fcPickTxt").textContent = en(data.common.pick_up);
    }
    buildFilters();
    render();
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && BYID[h]) openItem(h, false);
  }

  $("fcX").addEventListener("click", closeDlg);
  $("fcDlg").addEventListener("click", function(e){ if (e.target === this) closeDlg(); });
  $("fcDlg").addEventListener("close", function(){
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  window.addEventListener("hashchange", function(){
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && BYID[h]) openItem(h, false);
  });

  fetch("furniture-catalog.json", { cache: "no-cache" })
    .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(init)
    .catch(function(){
      $("fcList").innerHTML = "";
      $("fcList").appendChild(el("p", "fc-empty", "Could not load the catalog. Please refresh the page."));
    });
})();
