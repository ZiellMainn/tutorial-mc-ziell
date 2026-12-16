/* KATALOG SKIN (skins.html). Data: skins.json, gambar: img/skins/*.webp.
   Dua-duanya dibuat dari game dengan tools/web/skins.py di proyek mod. */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var el = function(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  var t = function(k, n){ return (EV.t(k) || "").replace("{n}", n); };
  var G = [], st = { q: "", from: "all", series: "all" }, open = null, failed = false;
  var from = function(g){ return g.vip ? "vip" : g.id === "pass" ? "pass" : "gacha"; };
  var src = function(v){ return "img/skins/" + v[0] + ".webp"; };
  var nCol = function(it){ return it.v.length === 1 ? t("color1") : t("colors", it.v.length); };

  function match(g, it){
    if (st.from !== "all" && from(g) !== st.from) return false;
    if (st.series !== "all" && g.id !== st.series) return false;
    var hay = (g.name + " " + it.name + " " + it.slot + " " + it.v.map(function(v){ return v[1]; }).join(" ")).toLowerCase();
    return st.q.split(/\s+/).every(function(w){ return hay.indexOf(w) >= 0; });
  }
  function card(g, it){
    var b = el("button", "fc-card"), art = el("div", "fc-art"), i = new Image();
    b.type = "button";
    i.loading = "lazy"; i.alt = ""; i.width = i.height = 220; i.src = src(it.v[0]);
    art.appendChild(i);
    if (it.stars) art.appendChild(el("span", "fc-stars", "★".repeat(it.stars)));
    b.appendChild(art);
    b.appendChild(el("span", "fc-name", it.name));
    b.appendChild(el("span", "fc-meta", nCol(it)));
    var dots = el("span", "sk-dots");
    it.v.forEach(function(v){ var d = el("i"); d.style.setProperty("--c", v[2]); dots.appendChild(d); });
    b.appendChild(dots);
    b.onclick = function(){ show(g, it, 0); };
    return b;
  }
  function render(){
    var list = $("skList"), n = 0; list.innerHTML = "";
    if (failed) { list.appendChild(el("p", "fc-empty", t("err"))); return; }
    G.forEach(function(g){
      var items = g.items.filter(function(it){ return match(g, it); });
      if (!items.length) return;
      n += items.length;
      var sec = el("section", "fc-sec"), head = el("div", "fc-head"), h = el("h2", "fc-h2"), grid = el("div", "fc-grid");
      head.appendChild(el("p", "fc-kick", t(from(g))));
      h.appendChild(el("span", null, g.name));
      head.appendChild(h);
      items.forEach(function(it){ grid.appendChild(card(g, it)); });
      sec.appendChild(head); sec.appendChild(grid); list.appendChild(sec);
    });
    $("skCount").textContent = t("shown", n);
    if (!n && G.length) list.appendChild(el("p", "fc-empty", t("none")));
  }
  function chips(){
    [["skFrom", "from", ["all", "gacha", "pass", "vip"].map(function(k){ return [k, t(k)]; })],
     ["skSeries", "series", [["all", t("all")]].concat(G.filter(function(g){ return st.from === "all" || from(g) === st.from; }).map(function(g){ return [g.id, g.name]; }))]
    ].forEach(function(r){
      var box = $(r[0]); box.innerHTML = "";
      r[2].forEach(function(c){
        var b = el("button", "fc-chip"); b.type = "button"; b.appendChild(el("span", null, c[1]));
        b.setAttribute("aria-pressed", st[r[1]] === c[0]);
        b.onclick = function(){ st[r[1]] = c[0]; if (r[1] === "from") st.series = "all"; chips(); render(); };
        box.appendChild(b);
      });
    });
  }
  function show(g, it, k){
    open = [g, it, k];
    var v = it.v[k], box = $("skVars"), dlg = $("skDlg");
    dlg.style.setProperty("--tc", v[2]);
    $("skImg").src = src(v);
    $("skTag").textContent = g.name;
    $("skStars").textContent = "★".repeat(it.stars);
    $("skName").textContent = it.name;
    $("skCol").textContent = v[1] === it.name ? "" : v[1];
    $("skHow").textContent = g.how[EV.lang()] || g.how.en;
    $("skVl").textContent = nCol(it);
    box.innerHTML = "";
    it.v.forEach(function(x, i){
      var b = el("button", "fc-v"), im = new Image();
      b.type = "button"; b.title = x[1]; b.setAttribute("aria-label", x[1]);
      if (i === k) b.setAttribute("aria-current", "true");
      im.alt = ""; im.src = src(x); b.appendChild(im);
      b.onclick = function(){ show(g, it, i); $("skVars").children[i].focus(); };
      box.appendChild(b);
    });
    if (!dlg.open) dlg.showModal();
  }
  $("skX").onclick = function(){ $("skDlg").close(); };
  $("skDlg").addEventListener("click", function(e){ if (e.target === this) this.close(); });
  $("skDlg").addEventListener("close", function(){ open = null; });
  $("skQ").addEventListener("input", function(){ st.q = this.value.trim().toLowerCase(); render(); });
  function all(){ $("skQ").placeholder = t("q"); chips(); render(); if (open) show(open[0], open[1], open[2]); }
  EV.onLang(all);

  fetch("skins.json?v=1216a").then(function(r){ if (!r.ok) throw 0; return r.json(); }).then(function(d){
    G = d.groups;
    var items = [].concat.apply([], G.map(function(g){ return g.items; }));
    $("skD").textContent = items.length;
    $("skN").textContent = items.reduce(function(a, it){ return a + it.v.length; }, 0);
    var h = location.hash.slice(1);   // skins.html#ruby = satu series
    if (G.some(function(g){ return g.id === h; })) st.series = h;
    all();
  }).catch(function(){ failed = true; all(); });
})();
