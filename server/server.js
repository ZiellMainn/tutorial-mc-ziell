/* =====================================================================
   Evanthe · server pembayaran iPaymu  (Node 18+, tanpa dependency)
   ---------------------------------------------------------------------
   POST /api/checkout          {id, user}  -> {url}  (buat transaksi iPaymu)
   POST /api/ipaymu/notify     callback iPaymu (dicek ulang ke API iPaymu)
   GET  /api/order/:ref        status pesanan + kode redeem (untuk halaman selesai)
   GET  /api/health            cek hidup
   Semua rahasia dibaca dari environment (lihat server/.env.example).
   ===================================================================== */
"use strict";
const http = require("http");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const CATALOG = require("../assets/catalog.js");
const ENV = process.env;
const PORT = +(ENV.PORT || 8787);
const SITE = (ENV.SITE_URL || "").replace(/\/$/, "");            // https://evanthe.my.id
const IPAYMU_BASE = ENV.IPAYMU_BASE || (ENV.IPAYMU_SANDBOX === "0" ? "https://my.ipaymu.com" : "https://sandbox.ipaymu.com");
const VA = ENV.IPAYMU_VA || "", KEY = ENV.IPAYMU_KEY || "";
const PANEL = (ENV.PANEL_URL || "https://panel.zknesia.my.id").replace(/\/$/, "");
const PANEL_SERVER = ENV.PANEL_SERVER || "e3df5790";
const PANEL_KEY = ENV.PANEL_KEY || "";
const DATA = ENV.DATA_DIR || path.join(__dirname, "data");
const ORDERS = path.join(DATA, "orders.json");

fs.mkdirSync(DATA, { recursive: true });

/* ---------- penyimpanan pesanan (file JSON, tulis atomik) ---------- */
let orders = {};
try { orders = JSON.parse(fs.readFileSync(ORDERS, "utf8")); } catch (e) { orders = {}; }
function save() {
  const tmp = ORDERS + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(orders, null, 1));
  fs.renameSync(tmp, ORDERS);
}
function log(...a) { console.log(new Date().toISOString(), ...a); }

/* ---------- util ---------- */
const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // tanpa 0/O/1/I biar nggak salah baca
function randCode(n) { const b = crypto.randomBytes(n); let s = ""; for (let i = 0; i < n; i++) s += ALNUM[b[i] % ALNUM.length]; return s; }
function newRef() { return "EV" + Date.now().toString(36).toUpperCase() + randCode(10); }
function redeemCode() { return "EV-" + randCode(4) + "-" + randCode(4) + "-" + randCode(4); }   // 17 karakter, sesuai aturan mod (A-Z0-9-, 8–24)
function sha256(s) { return crypto.createHash("sha256").update(s).digest("hex"); }
function stamp() { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().replace(/[-:T]/g, "").slice(0, 14); } // WIB

async function ipaymu(pathname, body) {
  const json = JSON.stringify(body);
  const sign = crypto.createHmac("sha256", KEY).update(`POST:${VA}:${sha256(json).toLowerCase()}:${KEY}`).digest("hex");
  const r = await fetch(IPAYMU_BASE + pathname, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", va: VA, signature: sign, timestamp: stamp() },
    body: json
  });
  const t = await r.text();
  let j; try { j = JSON.parse(t); } catch (e) { throw new Error("iPaymu bukan JSON: " + r.status + " " + t.slice(0, 200)); }
  if (!r.ok || (j.Status && j.Status !== 200)) throw new Error("iPaymu " + (j.Status || r.status) + ": " + (j.Message || t.slice(0, 200)));
  return j;
}

async function panelCommand(cmd) {
  const r = await fetch(`${PANEL}/api/client/servers/${PANEL_SERVER}/command`, {
    method: "POST",
    headers: { Authorization: "Bearer " + PANEL_KEY, "Content-Type": "application/json", Accept: "Application/vnd.pterodactyl.v1+json" },
    body: JSON.stringify({ command: cmd })
  });
  if (r.status !== 204) throw new Error("panel " + r.status + ": " + (await r.text()).slice(0, 200));
}

const CODES_FILE = ENV.CODES_FILE || "/world/ziellskills/gacha/codes.json";
async function panelCodeExists(code, product) {
  const r = await fetch(`${PANEL}/api/client/servers/${PANEL_SERVER}/files/contents?file=${encodeURIComponent(CODES_FILE)}`, {
    headers: { Authorization: "Bearer " + PANEL_KEY, Accept: "Application/vnd.pterodactyl.v1+json" }
  });
  if (!r.ok) throw new Error("baca codes.json " + r.status);
  const all = JSON.parse(await r.text());
  const c = all[code];
  return !!c && c.product === product && c.status !== "revoked";
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- alur pesanan ---------- */
async function checkout(id, user) {
  const item = CATALOG.find(x => x.id === id);
  if (!item || !item.mod) throw Object.assign(new Error("Paket tidak ada"), { code: 400 });
  // Starfall butuh hak harian di Supabase (edge function topup), belum didukung server iPaymu ini
  if (item.mod === "starfall") throw Object.assign(new Error("Starfall hanya lewat QRIS di website"), { code: 400 });
  if (!/^[A-Za-z0-9_.]{3,16}$/.test(user || "")) throw Object.assign(new Error("Nama Minecraft tidak valid"), { code: 400 });
  const ref = newRef();
  orders[ref] = { ref, id: item.id, mod: item.mod, nama: item.nama, harga: item.harga, user, status: "pending", created: new Date().toISOString() };
  save();
  const res = await ipaymu("/api/v2/payment", {
    product: [item.nama], qty: ["1"], price: [String(item.harga)],
    referenceId: ref, buyerName: user,
    returnUrl: `${SITE}/topup-selesai.html?ref=${ref}`,
    cancelUrl: `${SITE}/topup.html`,
    notifyUrl: `${SITE}/api/ipaymu/notify`
  });
  const url = res.Data && (res.Data.Url || res.Data.url);
  if (!url) throw new Error("iPaymu tidak mengirim Url");
  orders[ref].sid = res.Data.SessionID || res.Data.SessionId || null; save();
  log("checkout", ref, item.id, user);
  return { url, ref };
}

const busy = new Set();
async function fulfil(ref) {
  const o = orders[ref];
  if (!o || o.status === "paid" || busy.has(ref)) return;
  busy.add(ref);
  try {
    o.code = o.code || redeemCode(); save();     // kode dibuat sekali, retry pakai kode yang sama (command mod idempoten)
    await panelCommand(`redeemcode add ${o.code} ${o.mod} ${ref} ${o.user}`);
    let found = false;                              // command panel tanpa output: pastikan kodenya tersimpan di mod
    for (let i = 0; i < 10 && !found; i++) { await sleep(2000); found = await panelCodeExists(o.code, o.mod).catch(() => false); }
    if (!found) throw new Error("kode belum muncul di codes.json (server mati / mod lama?)");
    o.status = "paid"; o.paidAt = new Date().toISOString(); save();
    log("paid", ref, o.mod, o.user);
  } catch (e) {
    o.status = "paid_pending_code"; o.error = String(e.message || e); save();
    log("GAGAL bikin kode", ref, e.message);
    setTimeout(() => fulfil(ref), 60e3);       // coba lagi tiap menit (server mati/restart)
  } finally { busy.delete(ref); }
}

async function onNotify(form) {
  const trx = form.trx_id || form.trxId, ref = form.reference_id || form.referenceId;
  if (!trx || !ref || !orders[ref]) { log("notify diabaikan", JSON.stringify(form).slice(0, 300)); return; }
  // jangan percaya isi callback: cek langsung ke iPaymu
  const r = await ipaymu("/api/v2/transaction", { transactionId: Number(trx) || trx });
  const d = r.Data || {};
  const ok = Number(d.Status) === 1 || String(d.StatusDesc || "").toLowerCase() === "berhasil";
  const amount = Number(d.Amount || d.Total || d.SubTotal || 0);
  const refOk = !d.ReferenceId || d.ReferenceId === ref;
  orders[ref].trx = trx; orders[ref].ipaymuStatus = d.Status; save();
  if (!refOk) { log("notify ref beda", ref, d.ReferenceId); return; }
  if (ok && amount && amount < orders[ref].harga) { log("notify nominal kurang", ref, amount); return; }
  if (ok) await fulfil(ref);
  else if (Number(d.Status) === -2) { orders[ref].status = "expired"; save(); }
}

/* ---------- http ---------- */
function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}
function readBody(req, limit = 32e3) {
  return new Promise((ok, no) => {
    let b = ""; req.on("data", c => { b += c; if (b.length > limit) { no(new Error("terlalu besar")); req.destroy(); } });
    req.on("end", () => ok(b)); req.on("error", no);
  });
}
function parse(req, body) {
  const ct = req.headers["content-type"] || "";
  if (ct.includes("application/json")) { try { return JSON.parse(body || "{}"); } catch (e) { return {}; } }
  return Object.fromEntries(new URLSearchParams(body));
}
const hits = new Map();   // batas sederhana: 20 checkout / 10 menit / IP
function limited(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 600e3);
  a.push(now); hits.set(ip, a); return a.length > 20;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  try {
    if (req.method === "GET" && url.pathname === "/api/health") return send(res, 200, { ok: true, sandbox: IPAYMU_BASE.includes("sandbox") });
    if (req.method === "POST" && url.pathname === "/api/checkout") {
      if (limited(ip)) return send(res, 429, { error: "Terlalu banyak percobaan, coba lagi nanti." });
      const b = parse(req, await readBody(req));
      return send(res, 200, await checkout(b.id, String(b.user || "").trim()));
    }
    if (req.method === "POST" && url.pathname === "/api/ipaymu/notify") {
      const form = parse(req, await readBody(req));
      onNotify(form).catch(e => log("notify error", e.message));
      return send(res, 200, { ok: true });
    }
    const m = url.pathname.match(/^\/api\/order\/([A-Z0-9]{12,40})$/);
    if (req.method === "GET" && m) {
      const o = orders[m[1]];
      if (!o) return send(res, 404, { error: "Pesanan tidak ditemukan" });
      return send(res, 200, { ref: o.ref, nama: o.nama, harga: o.harga, user: o.user, status: o.status, code: o.status === "paid" ? o.code : null });
    }
    send(res, 404, { error: "not found" });
  } catch (e) {
    log("error", req.method, url.pathname, e.message);
    send(res, e.code || 500, { error: e.code ? e.message : "Terjadi kesalahan, coba lagi." });
  }
}).listen(PORT, "127.0.0.1", () => log("Evanthe pay jalan di port", PORT, IPAYMU_BASE));

// pesanan yang sudah lunas tapi kodenya belum masuk (mis. server MC mati): lanjutkan
Object.values(orders).filter(o => o.status === "paid_pending_code").forEach(o => setTimeout(() => fulfil(o.ref), 5e3));
