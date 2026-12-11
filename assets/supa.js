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
  /* upload file ke signed URL dari aksi upload_url */
  upload: function(url, file){
    var fd = new FormData(); fd.append("cacheControl", "3600"); fd.append("", file);
    return fetch(url, { method: "PUT", body: fd, headers: { "x-upsert": "true" } })
      .then(function(r){ if (!r.ok) throw new Error("upload " + r.status); });
  }
};
