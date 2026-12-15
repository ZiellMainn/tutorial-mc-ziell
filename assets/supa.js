/* Sambungan ke server top up (Supabase edge function "topup").
   Kunci di bawah adalah kunci PUBLIK (aman ditaruh di web). Semua data
   pesanan dikunci di server dan hanya bisa diakses lewat fungsi ini. */
var SUPA = {
  fn:  "https://tuttajzciaemhoiqokcz.supabase.co/functions/v1/topup",
  key: "sb_publishable_EFNgtQLO2zrEVcLwkVFKBg_MZWTHWYb",
  call: function(action, body, timeoutMs){
    var ctl = window.AbortController ? new AbortController() : null, t;
    if (ctl) t = setTimeout(function(){ ctl.abort(); }, timeoutMs || 15000);
    var data = {}; for (var k in (body || {})) data[k] = body[k]; data.action = action;
    return fetch(SUPA.fn, { method: "POST", signal: ctl && ctl.signal,
      headers: { "Content-Type": "application/json", "apikey": SUPA.key },
      body: JSON.stringify(data) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){
        clearTimeout(t);
        if (!r.ok) { var e = new Error(j.error || ("HTTP " + r.status)); e.status = r.status; throw e; }
        return j; }); });
  },
  /* saran nama pemain. Nama Bedrock diawali titik (.Nama), jadi dicari juga tanpa perlu ketik titiknya */
  names: function(q){
    var ask = function(s){ return SUPA.call("players", { q: s }, 6000); };
    return Promise.all([ask(q), q.charAt(0) === "." ? null : ask("." + q).catch(function(){ return null; })]).then(function(r){
      return { names: (r[0].names || []).concat((r[1] && r[1].names) || []).slice(0, 6), known: r[0].known };
    });
  },
  /* upload file ke signed URL dari aksi upload_url */
  upload: function(url, file){
    var fd = new FormData(); fd.append("cacheControl", "3600"); fd.append("", file);
    return fetch(url, { method: "PUT", body: fd, headers: { "x-upsert": "true" } })
      .then(function(r){ if (!r.ok) throw new Error("upload " + r.status); });
  }
};
