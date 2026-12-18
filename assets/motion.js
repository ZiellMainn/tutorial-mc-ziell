/* Animasi UI Evanthe (referensi video fal 18 Des):
   1. Floating notch  → tab bar bawah di HP, bulatan aktif "melompat" ke tab baru
   2. Spring segmented → tombol bahasa BM/ID/EN, pil geser memantul
   3. Spring pop       → tab Java/Bedrock & CurseForge/Manual di tutorial
   4. Expand search    → kolom cari Furniture/Resep/Skin memanjang dari bulatan
   Semua menghormati prefers-reduced-motion (lihat CSS). */
(function(){
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ICON = {
    "./": '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
    "tutorial.html": '<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v14H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/><path d="M9 8.5h6"/>',
    "topup.html": '<path d="M5 8h14l-1.2 11.1a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
    "furniture.html": '<path d="M5 12V9a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3.5 12.5a1.5 1.5 0 0 1 3 0V15h11v-2.5a1.5 1.5 0 0 1 3 0V18h-17z"/><path d="M6 18v2M18 18v2"/>',
    "skins.html": '<path d="M8.5 4 4 6.5l1.8 4L8 9.6V20h8V9.6l2.2.9 1.8-4L15.5 4a3.5 3.5 0 0 1-7 0z"/>'
  };

  /* ---------- 1. Floating notch tab bar (HP) ---------- */
  function tabbar(){
    var links = [].slice.call(document.querySelectorAll(".nav .links a")).filter(function(a){
      return ICON[a.getAttribute("href")];
    });
    if (links.length < 3) return;
    links.forEach(function(a){ a.classList.add("ev-in-tab"); });
    document.querySelectorAll('.nav .links a[href*="discord"]').forEach(function(a){ if (!a.hasAttribute("aria-label")) a.setAttribute("aria-label", "Discord"); });
    var bar = document.createElement("nav");
    bar.className = "ev-tabbar"; bar.setAttribute("aria-label", "Menu");
    var html = '<div class="ev-tb-bg"></div><span class="ev-tb-knob" aria-hidden="true"></span>';
    links.forEach(function(a, i){
      var cur = a.getAttribute("aria-current") === "page";
      html += '<a href="' + a.getAttribute("href") + '" data-i="' + i + '"' + (cur ? ' aria-current="page"' : "") + '>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[a.getAttribute("href")] + '</svg><span class="lb"></span></a>';
    });
    bar.innerHTML = html;
    document.body.appendChild(bar);
    document.body.classList.add("has-tabbar");
    var tabs = [].slice.call(bar.querySelectorAll("a"));
    // label ikut teks menu atas (termasuk saat ganti bahasa)
    links.forEach(function(a, i){
      var src = a.querySelector("span") || a, dst = tabs[i].querySelector(".lb");
      // fx.js memecah huruf (letterSwap) jadi teks dobel; aria-label berisi teks bersih
      var sync = function(){ var t = src.getAttribute("aria-label") || src.textContent.trim(); dst.textContent = t; tabs[i].setAttribute("aria-label", t); };
      sync(); new MutationObserver(sync).observe(src, { attributes: true, attributeFilter: ["aria-label"], childList: true, subtree: true });
    });
    var active = tabs.findIndex(function(t){ return t.hasAttribute("aria-current"); });
    function place(i, instant){
      if (i < 0) { bar.classList.add("no-active"); return; }
      bar.classList.remove("no-active");
      var t = tabs[i], x = t.offsetLeft + t.offsetWidth / 2;
      if (instant) bar.classList.add("instant");
      bar.style.setProperty("--x", x + "px");
      bar.querySelector(".ev-tb-knob").innerHTML = t.querySelector("svg").outerHTML;
      tabs.forEach(function(o, k){ o.classList.toggle("on", k === i); });
      if (instant) { bar.offsetWidth; bar.classList.remove("instant"); }
    }
    var fromHref = sessionStorage.getItem("evNavFrom");
    var from = tabs.findIndex(function(t){ return t.getAttribute("href") === fromHref; });
    if (!reduce && from >= 0 && from !== active && active >= 0) {
      place(from, true);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ bar.classList.add("hop"); place(active); }); });
    } else place(active, true);
    addEventListener("resize", function(){ place(active, true); });
    if (document.fonts) document.fonts.ready.then(function(){ setTimeout(function(){ place(active, true); }, 650); });
    tabs.forEach(function(t, i){
      t.addEventListener("click", function(e){
        if (i === active || e.metaKey || e.ctrlKey || e.shiftKey || reduce) return;
        e.preventDefault();
        if (active >= 0) sessionStorage.setItem("evNavFrom", tabs[active].getAttribute("href"));
        bar.classList.remove("hop"); bar.offsetWidth; bar.classList.add("hop");
        active = i; place(i);
        setTimeout(function(){ location.href = t.href; }, 320);
      });
    });
  }


  /* ---------- 1b. Menu atas laptop: pil geser + titik melompat ---------- */
  function desknav(){
    var box = document.querySelector(".nav .links");
    if (!box) return;
    var links = [].slice.call(box.querySelectorAll("a"));
    var pill = document.createElement("span"); pill.className = "ev-nav-pill"; pill.setAttribute("aria-hidden", "true");
    pill.innerHTML = "<i></i>";
    box.insertBefore(pill, box.firstChild); box.classList.add("ev-nav");
    var active = links.findIndex(function(a){ return a.getAttribute("aria-current") === "page"; });
    function place(i, instant){
      if (i < 0 || !box.offsetWidth) { pill.style.opacity = 0; return; }
      var a = links[i];
      if (instant) pill.classList.add("instant");
      pill.style.opacity = 1;
      pill.style.width = a.offsetWidth + "px";
      pill.style.transform = "translateX(" + a.offsetLeft + "px)";
      links.forEach(function(o, k){ o.classList.toggle("ev-on", k === i); });
      if (instant) { pill.offsetWidth; pill.classList.remove("instant"); }
      else { pill.classList.remove("hop"); pill.offsetWidth; pill.classList.add("hop"); }
    }
    var fromHref = sessionStorage.getItem("evNavFrom");
    var from = links.findIndex(function(a){ return a.getAttribute("href") === fromHref; });
    if (!reduce && from >= 0 && active >= 0 && from !== active) {
      place(from, true);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ place(active); }); });
    } else place(active, true);
    addEventListener("resize", function(){ place(active, true); });
    if (document.fonts) document.fonts.ready.then(function(){ if (!pill.classList.contains("hop")) place(active, true); else setTimeout(function(){ place(active, true); }, 650); });
    links.forEach(function(a, i){
      if (a.target === "_blank") return;
      a.addEventListener("click", function(e){
        if (i === active || e.metaKey || e.ctrlKey || e.shiftKey || reduce || !box.offsetWidth) return;
        e.preventDefault();
        if (active >= 0) sessionStorage.setItem("evNavFrom", links[active].getAttribute("href"));
        place(i); active = i;
        setTimeout(function(){ location.href = a.href; }, 320);
      });
    });
  }

  /* ---------- 2. Spring segmented (bahasa) ---------- */
  function segmented(group, sel){
    var thumb = document.createElement("span");
    thumb.className = "ev-seg-thumb"; thumb.setAttribute("aria-hidden", "true");
    group.insertBefore(thumb, group.firstChild);
    group.classList.add("ev-seg");
    var first = true;
    function move(){
      var on = group.querySelector(sel);
      if (!on) { thumb.style.opacity = 0; return; }
      thumb.style.opacity = 1;
      if (first) thumb.style.transition = "none";
      thumb.style.width = on.offsetWidth + "px";
      thumb.style.transform = "translateX(" + on.offsetLeft + "px)";
      if (first) { thumb.offsetWidth; thumb.style.transition = ""; }
      if (!first && !reduce) { thumb.classList.remove("squish"); thumb.offsetWidth; thumb.classList.add("squish"); }
      first = false;
    }
    // hanya tombol, bukan thumb sendiri (kelas squish di thumb bikin loop)
    new MutationObserver(function(rs){
      if (rs.some(function(r){ return r.target !== thumb; })) move();
    }).observe(group, { attributes: true, subtree: true, attributeFilter: ["aria-pressed", "aria-selected"] });
    addEventListener("resize", function(){ first = true; move(); });
    if (document.fonts) document.fonts.ready.then(function(){ first = true; move(); });
    move();
  }

  /* ---------- 3. Spring pop (tab tutorial) ---------- */
  function pops(){
    document.querySelectorAll('[role="tab"]').forEach(function(t){
      new MutationObserver(function(){
        if (t.getAttribute("aria-selected") !== "true" || reduce) return;
        t.classList.remove("ev-pop"); t.offsetWidth; t.classList.add("ev-pop");
        var p = document.getElementById(t.getAttribute("aria-controls"));
        if (p) { p.classList.remove("ev-rise"); p.offsetWidth; p.classList.add("ev-rise"); }
      }).observe(t, { attributes: true, attributeFilter: ["aria-selected"] });
    });
  }

  /* ---------- 4. Expand search ---------- */
  function search(){
    document.querySelectorAll(".fc-search").forEach(function(s){
      if (reduce) return;
      s.classList.add("ev-expand");
      var io = new IntersectionObserver(function(es){
        es.forEach(function(e){ if (e.isIntersecting) { s.classList.add("go"); io.disconnect(); } });
      }, { threshold: .6 });
      io.observe(s);
    });
  }

  function init(){
    try { tabbar(); } catch (e) { console.error(e); }
    try { desknav(); } catch (e) { console.error(e); }
    sessionStorage.removeItem("evNavFrom");
    document.querySelectorAll(".nav .langs").forEach(function(g){ segmented(g, '[aria-pressed="true"]'); });
    pops(); search();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
