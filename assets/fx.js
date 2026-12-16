/* =====================================================================
   Evanthe · efek halaman (tanpa library, jalan langsung di GitHub Pages)
   - bahasa (BM / ID / EN), disimpan di localStorage "lang" (sama dengan tutorial)
   - letter swap, text rotate, variable font hover, pixel trail,
     elastic line, parallax floating, stacking cards, reveal, tombol salin
   Halaman mengisi window.PAGE_T = { ms:{...}, id:{...}, en:{...} } sebelum file ini.
   ===================================================================== */
(function(){
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && matchMedia("(pointer: fine)").matches;
  var store = {get:function(k){try{return localStorage.getItem(k);}catch(e){return null;}},
               set:function(k,v){try{localStorage.setItem(k,v);}catch(e){}}};

  /* ---------- teks nav & footer (sama di semua halaman) ---------- */
  var NAV = {
    ms:{dc:"Discord",dcJoin:"Sertai Discord",home:"Utama",tut:"Cara masuk",shop:"Top up",furn:"Perabot",skin:"Skin",rec:"Resipi",log:"Changelog",files:"Fail mod",copy:"Salin",copied:"Disalin ✓",
        fnote:"Evanthe ialah server Minecraft komuniti. Bukan produk rasmi Minecraft, tidak berkaitan dengan Mojang atau Microsoft.",
        fserver:"Server",fhelp:"Bantuan",ask:"Tanya di Discord server",faq:"Soalan lazim",kontak:"Hubungi kami",syarat:"Terma & syarat",refund:"Polisi refund"},
    id:{dc:"Discord",dcJoin:"Gabung Discord",home:"Beranda",tut:"Cara masuk",shop:"Top up",furn:"Furnitur",skin:"Skin",rec:"Resep",log:"Changelog",files:"File mod",copy:"Salin",copied:"Tersalin ✓",
        fnote:"Evanthe adalah server Minecraft komunitas. Bukan produk resmi Minecraft, tidak berafiliasi dengan Mojang atau Microsoft.",
        fserver:"Server",fhelp:"Bantuan",ask:"Tanya di Discord server",faq:"FAQ",kontak:"Kontak",syarat:"Syarat & Ketentuan",refund:"Kebijakan Refund"},
    en:{dc:"Discord",dcJoin:"Join Discord",home:"Home",tut:"How to join",shop:"Top up",furn:"Furniture",skin:"Skins",rec:"Recipes",log:"Changelog",files:"Mod files",copy:"Copy",copied:"Copied ✓",
        fnote:"Evanthe is a community Minecraft server. Not an official Minecraft product, not affiliated with Mojang or Microsoft.",
        fserver:"Server",fhelp:"Help",ask:"Ask in the server's Discord",faq:"FAQ",kontak:"Contact",syarat:"Terms & Conditions",refund:"Refund Policy"}
  };
  var PT = window.PAGE_T || {};
  var LANGS = ["ms","id","en"];
  var lang = store.get("lang");
  if (LANGS.indexOf(lang) < 0) {
    var n = (navigator.language || "ms").toLowerCase();
    lang = n.indexOf("id") === 0 ? "id" : (n.indexOf("en") === 0 ? "en" : "ms");
  }
  function t(key){ var p = PT[lang] || {}; return p[key] !== undefined ? p[key] : (NAV[lang] || {})[key]; }
  var hooks = [];
  function applyLang(l){
    lang = l; store.set("lang", l);
    if (window.PAGE_T) document.documentElement.lang = l;
    document.querySelectorAll("[data-t]").forEach(function(el){
      var v = t(el.getAttribute("data-t")); if (v === undefined) return;
      if (el.hasAttribute("data-ls")) { el.setAttribute("aria-label", stripTags(v)); letterSwap(el, stripTags(v)); }
      else if (el.hasAttribute("data-vf")) { variableHover(el, stripTags(v)); }
      else el.innerHTML = v;
    });
    document.querySelectorAll("[data-lang]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-lang") === l); });
    hooks.forEach(function(f){ f(l); });
  }
  function stripTags(s){ var d = document.createElement("div"); d.innerHTML = s; return d.textContent; }
  document.querySelectorAll("[data-lang]").forEach(function(b){
    b.addEventListener("click", function(){ applyLang(b.getAttribute("data-lang")); });
  });

  /* ---------- letter swap (hover: huruf naik satu-satu) ---------- */
  function letterSwap(el, label){
    label = label || el.textContent;
    var from = el.getAttribute("data-stagger") || "first";
    el.classList.add("ls"); el.innerHTML = "";
    var chars = Array.from(label), n = chars.length;
    chars.forEach(function(c, i){
      var o = document.createElement("span"); o.className = "ch"; o.setAttribute("aria-hidden","true");
      var d = from === "last" ? n-1-i : from === "center" ? Math.abs(i-(n-1)/2) : i;
      var a = document.createElement("span"), b = document.createElement("span");
      a.textContent = b.textContent = c;
      a.style.transitionDelay = b.style.transitionDelay = (d*0.025)+"s";
      o.appendChild(a); o.appendChild(b); el.appendChild(o);
    });
    if (!el._ls) {
      el._ls = true;
      var host = el.closest("a,button") || el;
      host.addEventListener("mouseenter", function(){ if(!reduce) el.classList.add("on"); });
      host.addEventListener("mouseleave", function(){ el.classList.remove("on"); });
      host.addEventListener("focus", function(){ if(!reduce) el.classList.add("on"); });
      host.addEventListener("blur", function(){ el.classList.remove("on"); });
    }
  }

  /* ---------- variable font hover by letter ---------- */
  function variableHover(el, label){
    label = label || el.textContent;
    var from = el.getAttribute("data-from") || "'wght' 380, 'slnt' 0";
    var to = el.getAttribute("data-to") || "'wght' 900, 'slnt' -10";
    var st = el.getAttribute("data-stagger") || "first";
    el.classList.add("vf"); el.innerHTML = ""; el.setAttribute("aria-label", label);
    var chars = Array.from(label), n = chars.length, spans = [];
    chars.forEach(function(c, i){
      var s = document.createElement("span"); s.className = "ch"; s.textContent = c; s.setAttribute("aria-hidden","true");
      var d = st === "last" ? n-1-i : st === "center" ? Math.abs(i-(n-1)/2) : i;
      s.style.transitionDelay = (d*0.03)+"s"; s.style.fontVariationSettings = from;
      el.appendChild(s); spans.push(s);
    });
    var host = el.closest("li") || el;
    host.onmouseenter = function(){ spans.forEach(function(s){ s.style.fontVariationSettings = to; }); };
    host.onmouseleave = function(){ spans.forEach(function(s){ s.style.fontVariationSettings = from; }); };
  }

  /* ---------- text rotate ---------- */
  function TextRotate(el){
    this.el = el; this.i = 0; this.key = el.getAttribute("data-rotate");
    this.box = document.createElement("span"); this.box.className = "tr"; el.appendChild(this.box);
    var me = this;
    this.render(true);
    if (!reduce) setInterval(function(){ if (!document.hidden && !me.busy) me.next(); }, +(el.getAttribute("data-interval") || 2200));
    /* ukur ulang setelah font web selesai dimuat / layar berubah, biar kata nggak kepotong */
    var fit = function(){ var cur = me.box.querySelector(".w:last-child"); if (cur) me.box.style.width = me.measure(cur) + "px"; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
  }
  TextRotate.prototype.measure = function(node){
    var clone = this.box.cloneNode(false); clone.style.cssText = "position:absolute;visibility:hidden;width:auto;transition:none;white-space:nowrap";
    clone.appendChild(node.cloneNode(true)); this.el.appendChild(clone);
    var r = clone.getBoundingClientRect().width; clone.remove(); return Math.ceil(r) + 2;
  };
  TextRotate.prototype.list = function(){ var v = t(this.key); return Array.isArray(v) ? v : [String(v||"")]; };
  TextRotate.prototype.build = function(text){
    var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden","true");
    var chars = Array.from(text), n = chars.length;
    chars.forEach(function(c, i){
      var s = document.createElement("span"); s.className = "c"; s.textContent = c;
      s.style.transitionDelay = ((n-1-i)*0.025)+"s"; w.appendChild(s);
    });
    return w;
  };
  TextRotate.prototype.render = function(first){
    var list = this.list(); var text = list[this.i % list.length];
    var w = this.build(text), box = this.box, me = this;
    this.el.setAttribute("aria-label", text);
    var old = box.querySelector(".w");
    var measure = function(node){ return me.measure(node); };
    if (first || reduce || !old) {
      box.innerHTML = ""; box.appendChild(w); box.style.width = measure(w) + "px";
      requestAnimationFrame(function(){ w.querySelectorAll(".c").forEach(function(c){ c.classList.add("in"); }); });
      return;
    }
    old.querySelectorAll(".c").forEach(function(c){ c.classList.remove("in"); c.classList.add("out"); });
    this.busy = true;
    setTimeout(function(){
      box.style.width = measure(w) + "px";
      box.querySelectorAll(".w").forEach(function(x){ x.remove(); });   // buang semua kata lama
      box.appendChild(w); me.busy = false;
      requestAnimationFrame(function(){ requestAnimationFrame(function(){
        w.querySelectorAll(".c").forEach(function(c){ c.classList.add("in"); });
      }); });
    }, 380);
  };
  TextRotate.prototype.next = function(){ this.i++; this.render(false); };

  /* ---------- pixel trail (canvas) ---------- */
  function pixelTrail(canvas){
    if (reduce) return;
    var ctx = canvas.getContext("2d"), cells = new Map(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var colors = (canvas.getAttribute("data-colors") || "#f07fb2,#b99cf0,#e0679b").split(",");
    var fade = +(canvas.getAttribute("data-fade") || 650), size = 24, running = false;
    function resize(){
      var r = canvas.getBoundingClientRect();
      canvas.width = r.width*dpr; canvas.height = r.height*dpr;
      size = r.width < 720 ? 16 : 24;
    }
    resize(); addEventListener("resize", resize);
    function hit(x, y){
      var r = canvas.getBoundingClientRect();
      var cx = Math.floor((x - r.left)/size), cy = Math.floor((y - r.top)/size);
      if (cx < 0 || cy < 0 || x > r.right || y > r.bottom) return;
      var k = cx+","+cy;
      cells.set(k, {x:cx, y:cy, t:performance.now(), c:colors[(cx*7+cy*3) % colors.length]});
      if (!running) { running = true; requestAnimationFrame(draw); }
    }
    var host = canvas.parentNode;
    host.addEventListener("pointermove", function(e){ hit(e.clientX, e.clientY); });
    function draw(now){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      cells.forEach(function(c, k){
        var a = 1 - (now - c.t)/fade;
        if (a <= 0) { cells.delete(k); return; }
        ctx.globalAlpha = a*0.9; ctx.fillStyle = c.c;
        ctx.fillRect(c.x*size*dpr, c.y*size*dpr, size*dpr, size*dpr);
      });
      ctx.globalAlpha = 1;
      if (cells.size) requestAnimationFrame(draw); else running = false;
    }
  }

  /* ---------- parallax floating ---------- */
  function floating(root){
    var els = Array.from(root.querySelectorAll("[data-depth]"));
    if (reduce || !els.length) return;
    var sens = +(root.getAttribute("data-sensitivity") || -1);
    var tx = 0, ty = 0, cur = els.map(function(){ return {x:0,y:0}; });
    var host = root.parentNode;
    host.addEventListener("pointermove", function(e){
      var r = host.getBoundingClientRect();
      tx = (e.clientX - r.left - r.width/2); ty = (e.clientY - r.top - r.height/2);
    });
    host.addEventListener("pointerleave", function(){ tx = ty = 0; });
    var t0 = performance.now();
    (function loop(now){
      var bob = (now - t0)/1000;
      els.forEach(function(el, i){
        var d = +el.getAttribute("data-depth");
        var gx = tx*d*sens*0.02, gy = ty*d*sens*0.02 + Math.sin(bob*1.1 + i)*6*d/2;
        cur[i].x += (gx - cur[i].x)*0.06; cur[i].y += (gy - cur[i].y)*0.06;
        el.style.transform = "translate3d("+cur[i].x.toFixed(2)+"px,"+cur[i].y.toFixed(2)+"px,0)";
      });
      requestAnimationFrame(loop);
    })(t0);
  }

  /* ---------- elastic line ---------- */
  function elasticLine(box){
    var svg = box.querySelector("svg"), path = svg.querySelector("path");
    var W = 0, H = 0, cx = 0, cy = 0, vx = 0, vy = 0, grab = false, thr = 50;
    function size(){ var r = svg.getBoundingClientRect(); W = r.width; H = r.height; svg.setAttribute("viewBox","0 0 "+W+" "+H); if(!grab){cx = W/2; cy = H/2;} draw(); }
    function draw(){ path.setAttribute("d","M0 "+H/2+" Q"+cx.toFixed(1)+" "+cy.toFixed(1)+" "+W+" "+H/2); }
    size(); addEventListener("resize", size);
    if (reduce) return;
    // muncul dari tengah
    var grow = 0;
    (function intro(){ grow = Math.min(1, grow + 0.04); path.style.strokeDasharray = W; path.style.strokeDashoffset = W*(1-grow); if (grow < 1) requestAnimationFrame(intro); else path.style.strokeDasharray = "none"; })();
    box.addEventListener("pointermove", function(e){
      var r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (Math.abs(y - H/2) < thr || grab) { grab = Math.abs(y - H/2) < thr*1.6; if (grab) { cx = x; cy = H/2 + (y - H/2)*2; vx = vy = 0; draw(); } }
    });
    box.addEventListener("pointerleave", function(){ grab = false; });
    (function spring(){
      if (!grab) {
        var tx = W/2, ty = H/2;
        vx += (tx - cx)*0.12; vy += (ty - cy)*0.12; vx *= 0.82; vy *= 0.82;
        cx += vx; cy += vy;
        if (Math.abs(vy) > 0.01 || Math.abs(cy - ty) > 0.05) draw();
      }
      requestAnimationFrame(spring);
    })();
  }

  /* ---------- stacking cards ---------- */
  function stacking(root){
    var items = Array.from(root.querySelectorAll(".stack-item"));
    if (!items.length || reduce) return;
    function upd(){
      var vh = innerHeight;
      items.forEach(function(it, i){
        var card = it.firstElementChild;
        var depth = 0;
        for (var j = i+1; j < items.length; j++) {
          var r = items[j].getBoundingClientRect(), top = parseFloat(getComputedStyle(items[j]).top) || 0;
          var p = 1 - Math.min(1, Math.max(0, (r.top - top) / (vh*0.8)));
          depth += p;
        }
        var s = 1 - depth*0.045;
        card.style.transform = "scale("+s.toFixed(4)+")";
        card.style.filter = depth > 0.02 ? "brightness("+(1 - Math.min(depth,3)*0.06).toFixed(3)+")" : "";
      });
    }
    addEventListener("scroll", upd, {passive:true}); addEventListener("resize", upd); upd();
  }

  /* ---------- reveal saat discroll ---------- */
  function reveal(){
    var els = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window) || reduce) { els.forEach(function(e){ e.classList.add("shown"); }); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if (e.isIntersecting) { var d = +(e.target.getAttribute("data-reveal") || 0); setTimeout(function(){ e.target.classList.add("shown"); }, d*150); io.unobserve(e.target); } });
    }, {threshold:.15});
    els.forEach(function(e){ io.observe(e); });
  }

  /* ---------- tombol salin ---------- */
  document.querySelectorAll("[data-copytext]").forEach(function(b){
    b.addEventListener("click", function(){
      var txt = b.getAttribute("data-copytext");
      var done = function(){ b.classList.add("ok"); b.textContent = t("copied"); setTimeout(function(){ b.classList.remove("ok"); b.textContent = t("copy"); }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, done); else done();
    });
  });

  /* ---------- mulai ---------- */
  window.EV = {t:t, lang:function(){ return lang; }, onLang:function(f){ hooks.push(f); }, letterSwap:letterSwap, variableHover:variableHover, applyLang:applyLang};
  document.querySelectorAll("[data-ls]:not([data-t])").forEach(function(el){ letterSwap(el); });
  document.querySelectorAll("[data-vf]:not([data-t])").forEach(function(el){ variableHover(el); });
  var rots = [];
  document.querySelectorAll("[data-rotate]").forEach(function(el){ rots.push(new TextRotate(el)); });
  hooks.push(function(){ rots.forEach(function(r){ r.render(true); }); });
  document.querySelectorAll("canvas.trail").forEach(pixelTrail);
  document.querySelectorAll(".float").forEach(floating);
  document.querySelectorAll(".elastic").forEach(elasticLine);
  document.querySelectorAll(".stack").forEach(stacking);
  reveal();
  applyLang(lang);
})();
