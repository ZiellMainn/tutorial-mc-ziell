/* Alamat server otomatis: halaman ditulis dengan alamat Pierro. Kalau admin mengganti
   server Utama di Evanthe Panel, skrip ini menukar alamat lama → alamat Utama yang baru
   (teks, tombol Salin, dan teks tutorial setelah ganti bahasa). Kunci = kunci PUBLIK. */
(function(){
  var BAKED = { java: "pierro.arqonara.com:25252", host: "pierro.arqonara.com", port: "25230" };
  var URL = "https://tuttajzciaemhoiqokcz.supabase.co/rest/v1/rpc/public_server";
  var KEY = "sb_publishable_EFNgtQLO2zrEVcLwkVFKBg_MZWTHWYb";
  var now = null;

  function split(a){ var i = String(a || "").lastIndexOf(":"); return i > 0 ? [a.slice(0, i), a.slice(i + 1)] : [a, ""]; }
  function swap(t){
    if (!now || !t || t.indexOf(BAKED.host) < 0 && t.indexOf(BAKED.port) < 0) return t;
    return t.split(BAKED.java).join(now.java)
            .split(BAKED.host).join(now.host)
            .replace(new RegExp("\\b" + BAKED.port + "\\b", "g"), now.port);
  }
  function fix(root){
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var v = swap(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
    var els = (root.querySelectorAll ? root.querySelectorAll("[data-copytext],[data-type]") : []);
    for (var i = 0; i < els.length; i++) {
      ["data-copytext", "data-type"].forEach(function(a){
        var v = els[i].getAttribute(a); if (v != null) { var s = swap(v); if (s !== v) els[i].setAttribute(a, s); }
      });
    }
  }
  function apply(d){
    if (!d || !d.java || !d.bedrock) return;
    var b = split(d.bedrock);
    if (d.java === BAKED.java && b[0] === BAKED.host && b[1] === BAKED.port) return; // masih sama
    now = { java: d.java, host: b[0], port: b[1] };
    fix(document.body);
    new MutationObserver(function(ms){
      ms.forEach(function(m){
        if (m.type === "characterData") { var v = swap(m.target.nodeValue); if (v !== m.target.nodeValue) m.target.nodeValue = v; }
        else m.addedNodes.forEach(function(x){ x.nodeType === 3 ? (x.nodeValue = swap(x.nodeValue)) : x.nodeType === 1 && fix(x); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  try { apply(JSON.parse(localStorage.getItem("evServer") || "null")); } catch (e) {}
  fetch(URL, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: "{}" })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){
      if (!d) return;
      try { localStorage.setItem("evServer", JSON.stringify(d)); } catch (e) {}
      if (!now) apply(d);
    }).catch(function(){});
})();
