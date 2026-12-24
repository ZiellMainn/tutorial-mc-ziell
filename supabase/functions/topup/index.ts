// Edge function "topup" — pesanan Top up Evanthe (QRIS + bukti bayar + Acc admin)
// ---------------------------------------------------------------------------
// Aksi publik  : create, upload_url, submit, status, players, lookup, prices,
//                chat_start, chat_send, chat_poll, leaderboard
// Aksi admin   : login, list, approve, fulfill_manual, reject, vapid, push_sub, push_test,
//                chat_list, chat_get, chat_reply, chat_close,
//                starfall_list, starfall_sync, prices_admin, prices_set
// Harga        : bawaan di CATALOG; yang diubah admin disimpan di tabel topup_prices.
// Starfall (daily pass 30 hari): lihat STARFALL.md di root repo.
// Secrets (isi di dashboard Supabase → Edge Functions → Secrets):
//   ADMIN_PASS   password halaman admin
//   PANEL_KEY    API key client Pterodactyl (ptlc_...)
//   PANEL_URL    opsional, default https://panel.arqonara.com
//   PANEL_SERVER opsional, default 855c7dc0
// SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY otomatis tersedia.
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const CATALOG: Record<string, { mod: string; nama: string; harga: number; rm: number; maxQty?: number }> = {
  "rex-500":      { mod: "rex500",  nama: "500 Rex",             harga: 15000,  rm: 3.5 },
  "rex-1200":     { mod: "rex1200", nama: "1.200 Rex",           harga: 29000,  rm: 6.9 },
  "rex-3200":     { mod: "rex3200", nama: "3.200 Rex",           harga: 69000,  rm: 15.9 },
  "rex-6800":     { mod: "rex6800", nama: "6.800 Rex",           harga: 139000, rm: 31.9 },
  "pass-premium": { mod: "pass",    nama: "Battle Pass Premium", harga: 79000,  rm: 17.9 },
  "bundle-start": { mod: "starter", nama: "Starter Bundle",      harga: 99000,  rm: 22.5 },
  // Starfall: mod "starfall" tidak dikirim langsung. Tiap Starfall jadi 2 unit `rex500`
  // (1.000 Rex langsung) + hak harian 30 hari di tabel starfall_passes → file starfall.json.
  "starfall":     { mod: "starfall", nama: "Starfall",           harga: 110000, rm: 25,   maxQty: 3 },
  // Skin Series: semua warna satu series, permanen (mod: /topup kirim <nick> series_<nama> <order>)
  "series-ruby": { mod: "series_ruby", nama: "Ruby Skin Series", harga: 199000, rm: 45, maxQty: 1 },
  "series-purple": { mod: "series_purple", nama: "Purple World Skin Series", harga: 199000, rm: 45, maxQty: 1 },
  "series-medieval": { mod: "series_medieval", nama: "Medieval Skin Series", harga: 199000, rm: 45, maxQty: 1 },
  "series-valentine": { mod: "series_valentine", nama: "Valentine Skin Series", harga: 199000, rm: 45, maxQty: 1 },
  "series-mage": { mod: "series_mage", nama: "Mage Skin Series", harga: 199000, rm: 45, maxQty: 1 },
  "series-feral": { mod: "series_feral", nama: "Feral Fantasy Skin Series", harga: 199000, rm: 45, maxQty: 1 },
};
const SF = { days: 30, first: 1000, daily: 150, file: "/world/ziellskills/starfall.json" };
const ORIGINS = ["https://evanthe.my.id", "https://www.evanthe.my.id", "https://ziellmainn.github.io",
  "http://localhost:8765", "http://127.0.0.1:8765"];
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });
const enc = new TextEncoder();

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function rand(n: number) { const r = new Uint8Array(n); crypto.getRandomValues(r); return r; }
function code(n: number) { return Array.from(rand(n), (b) => ALPHA[b % ALPHA.length]).join(""); }
function b64u(buf: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(s: string) { return b64u(await crypto.subtle.digest("SHA-256", enc.encode(s))); }
async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}
class Fail extends Error { constructor(public status: number, msg: string) { super(msg); } }

async function limit(ip: string, kind: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count } = await db.from("hits").select("*", { count: "exact", head: true })
    .eq("kind", kind).eq("ip", ip).gte("at", since);
  if ((count ?? 0) >= max) throw new Fail(429, "too_many");
  await db.from("hits").insert({ ip, kind });
}

/* ---------------- admin token ---------------- */
const PASS = () => Deno.env.get("ADMIN_PASS") || "";
async function makeToken() {
  const exp = Date.now() + 30 * 864e5;
  return exp + "." + await hmac(PASS(), "admin." + exp);
}
async function checkAdmin(token: string | undefined) {
  if (!PASS() || !token) throw new Fail(401, "login");
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() || !same(sig, await hmac(PASS(), "admin." + exp))) throw new Fail(401, "login");
}

/* ---------------- panel Pterodactyl ---------------- */
function panel(path: string, init: RequestInit = {}) {
  const key = Deno.env.get("PANEL_KEY");
  if (!key) throw new Fail(500, "panel_key_missing");
  let base = (Deno.env.get("PANEL_URL") || "https://panel.arqonara.com").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) base = "https://" + base;   // secret kadang diisi tanpa https://
  const sid = Deno.env.get("PANEL_SERVER") || "855c7dc0";
  return fetch(`${base}/api/client/servers/${sid}${path}`, {
    ...init,
    headers: { "Authorization": `Bearer ${key}`, "Accept": "application/json", "Content-Type": "application/json", ...(init.headers || {}) },
  });
}
async function readCodes(): Promise<Record<string, any> | null> {
  const r = await panel("/files/contents?file=" + encodeURIComponent("/world/ziellskills/gacha/codes.json"));
  if (!r.ok) return null;
  try { return JSON.parse(await r.text()); } catch { return null; }
}
type Unit = { sub: string; mod: string; nama: string; sent?: boolean; pass_code?: string | null; sf?: "first" | "part" };
function unitsOf(o: Record<string, any>): Unit[] {
  return (o.units as Unit[]) || [{ sub: o.id, mod: o.product, nama: o.item_name, sent: o.status === "sent", pass_code: o.pass_code }];
}
function itemsOf(o: Record<string, any>) {
  return (o.items as { item: string; nama: string; qty: number; harga: number }[]) ||
    [{ item: o.item_id, nama: o.item_name, qty: 1, harga: CATALOG[o.item_id]?.harga ?? o.amount }];
}

/* daftar pemain yang pernah join (usercache.json), di-cache 10 menit.
   Nama lama tetap disimpan: Minecraft membuang nama dari usercache.json setelah sebulan nggak main. */
let playerCache: { at: number; names: string[] } | null = null;
async function players(maxAge = 600000): Promise<string[] | null> {
  if (playerCache && Date.now() - playerCache.at < maxAge) return playerCache.names;
  const { data } = await db.from("config").select("value, updated_at").eq("key", "players").maybeSingle();
  if (data && Date.now() - new Date(data.updated_at).getTime() < maxAge) {
    playerCache = { at: new Date(data.updated_at).getTime(), names: data.value as string[] };
    return playerCache.names;
  }
  if (!Deno.env.get("PANEL_KEY")) return (data?.value as string[]) || null;
  try {
    const r = await panel("/files/contents?file=" + encodeURIComponent("/usercache.json"));
    if (!r.ok) return (data?.value as string[]) || null;
    const list = JSON.parse(await r.text()) as { name: string }[];
    const names = [...new Set([...((data?.value as string[]) || []), ...list.map((x) => x.name)].filter((n) => typeof n === "string"))].sort((a, b) => a.localeCompare(b));
    await db.from("config").upsert({ key: "players", value: names, updated_at: new Date().toISOString() });
    playerCache = { at: Date.now(), names };
    return names;
  } catch {
    return (data?.value as string[]) || null;
  }
}

/** Nama persis seperti di server, atau null kalau belum pernah join. Daftar nggak bisa dibaca sama sekali: nama dipercaya. */
async function joinedName(nick: string): Promise<string | null> {
  const find = (l: string[]) => l.find((n) => n.toLowerCase() === nick.toLowerCase()) || null;
  const all = await players();
  if (!all) return nick;
  return find(all) || find(await players(20000) || []);   // mungkin baru saja join: baca ulang dari server
}

/* ---------------- web push ---------------- */
async function vapid() {
  const { data } = await db.from("config").select("value").eq("key", "vapid").maybeSingle();
  let exported = data?.value as webpush.ExportedVapidKeys | undefined;
  if (!exported) {
    exported = await webpush.exportVapidKeys(await webpush.generateVapidKeys({ extractable: true }));
    await db.from("config").insert({ key: "vapid", value: exported });
    const again = await db.from("config").select("value").eq("key", "vapid").single();   // kalau balapan, pakai yang tersimpan
    exported = again.data!.value as webpush.ExportedVapidKeys;
  }
  return await webpush.importVapidKeys(exported, { extractable: false });
}
async function pushAll(msg: Record<string, unknown>) {
  const { data: subs } = await db.from("push_subs").select("*");
  if (!subs?.length) return 0;
  const keys = await vapid();
  const app = await webpush.ApplicationServer.new({ contactInformation: "mailto:ichinoseziell@gmail.com", vapidKeys: keys });
  let ok = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await app.subscribe({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } })
        .pushTextMessage(JSON.stringify(msg), { urgency: webpush.Urgency.High, ttl: 86400 });
      ok++;
    } catch (e) {
      const st = (e as { response?: Response }).response?.status;
      if (st === 404 || st === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      console.error("push", st, String(e));
    }
  }));
  return ok;
}

/* ---------------- log top up ke Discord (#topup-log, khusus admin) ---------------- */
// Webhook diambil dari tabel discord_channels (slug "topup-log", dibuat lewat Evanthe Panel).
// Tanpa IP, kode klaim, atau foto bukti. Kalau gagal, order tetap jalan.
const LOG = {
  new:    { t: "🧾 Bukti bayar masuk", c: 0xF2C14E },
  sent:   { t: "✅ Terkirim",          c: 0x5BC08A },
  manual: { t: "🛠️ Dikirim manual",    c: 0x6FA8DC },
  reject: { t: "❌ Ditolak",           c: 0xE06666 },
  failed: { t: "⚠️ Gagal kirim",       c: 0xE69138 },
} as const;
async function topupLog(kind: keyof typeof LOG, o: Record<string, any>, extra?: string) {
  try {
    const { data } = await db.from("discord_channels").select("webhook_url").eq("slug", "topup-log").maybeSingle();
    if (!data?.webhook_url) return;
    const harga = "Rp" + Number(o.amount).toLocaleString("id-ID") + (o.amount_rm ? ` · RM${o.amount_rm}` : "");
    const items = itemsOf(o).map((x) => `${x.nama}${x.qty > 1 ? " ×" + x.qty : ""}`).join(", ");
    const fields = [
      { name: "Order", value: "`" + o.id + "`", inline: true },
      { name: "Nick", value: "`" + o.nick + "`", inline: true },
      { name: "Harga", value: harga, inline: true },
      { name: "Item", value: items.slice(0, 1000) || "-", inline: false },
    ];
    if (extra) fields.push({ name: "Catatan", value: extra.slice(0, 1000), inline: false });
    await fetch(data.webhook_url + "?wait=false", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "Evanthe Top Up", allowed_mentions: { parse: [] },
        embeds: [{ title: LOG[kind].t, color: LOG[kind].c, fields, timestamp: new Date().toISOString() }] }),
    });
  } catch (e) { console.error("topupLog", e); }
}

/* ---------------- helpers ---------------- */
async function getOrder(id: string, claim: string) {
  if (!/^EV-[A-Z2-9]{6}$/.test(id || "") || !claim) throw new Fail(404, "not_found");
  const { data } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (!data || !same(data.claim_hash, await sha256(claim))) throw new Fail(404, "not_found");
  return data;
}
function publicView(o: Record<string, any>, full = true) {
  const v: Record<string, unknown> = { order: o.id, status: o.status, nick: o.nick, item: o.item_name, items: itemsOf(o),
    amount: o.amount, amount_rm: o.amount_rm, created_at: o.created_at, submitted_at: o.submitted_at, decided_at: o.decided_at };
  if (full) {
    v.note = o.status === "rejected" ? o.note : null;
    v.pass_code = o.status === "sent" ? o.pass_code : null;
  }
  return v;
}
const MAX_QTY = 10, MAX_UNITS = 20;
async function chatAuth(id: string, claim: string) {
  if (!/^CH-[A-Z2-9]{8}$/.test(id || "") || !claim) throw new Fail(404, "not_found");
  const { data } = await db.from("chats").select("*").eq("id", id).maybeSingle();
  if (!data || !same(data.claim_hash, await sha256(claim))) throw new Fail(404, "not_found");
  return data;
}
function clean(t: unknown, max = 1000) {
  const s = String(t ?? "").replace(/[\u0000-\u0008\u000B-\u001F]/g, "").trim().slice(0, max);
  if (!s) throw new Fail(400, "empty");
  return s;
}
async function chatPush(c: Record<string, any>, text: string, force = false) {
  // satu notifikasi per chat tiap 3 menit, kecuali pesan pertama
  if (!force && c.pushed_at && Date.now() - new Date(c.pushed_at).getTime() < 180000) return;
  await db.from("chats").update({ pushed_at: new Date().toISOString() }).eq("id", c.id);
  pushAll({ title: "Chat dari " + (c.nick || "pengunjung"), body: text.slice(0, 120), tag: c.id, url: "./#chat-" + c.id })
    .catch((e) => console.error(e));
}

/* ---------------- Starfall ---------------- */
// Tanggal dihitung per hari WIB (UTC+7). Hari aktivasi = hari ke-1.
function wibDate(d = new Date()) { return new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10); }
function addDays(day: string, n: number) {
  const t = new Date(day + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10);
}
type SfPass = { unit_sub: string; order_id: string; nick: string; start_date: string; end_date: string };
async function grantStarfall(o: Record<string, any>, units: Unit[]): Promise<SfPass[]> {
  const keys = units.filter((u) => u.sf === "first").map((u) => u.sub);
  if (!keys.length) return [];
  const { data: have } = await db.from("starfall_passes").select("unit_sub").in("unit_sub", keys);
  const todo = keys.filter((k) => !(have || []).some((h) => h.unit_sub === k));
  const out: SfPass[] = [];
  for (const k of todo) {
    // beli lagi saat masih aktif → masa baru mulai sehari setelah masa terakhir habis
    const { data: last } = await db.from("starfall_passes").select("end_date").ilike("nick", o.nick.replace(/_/g, "\\_"))
      .order("end_date", { ascending: false }).limit(1);
    const today = wibDate();
    const after = last?.[0]?.end_date ? addDays(last[0].end_date, 1) : today;
    const start = after > today ? after : today;
    const row = { unit_sub: k, order_id: o.id, nick: o.nick, start_date: start, end_date: addDays(start, SF.days - 1),
      days: SF.days, rex_first: SF.first, rex_daily: SF.daily };
    const { error } = await db.from("starfall_passes").insert(row);
    if (error && error.code !== "23505") throw new Error("starfall insert " + error.message);
    if (!error) out.push(row);
  }
  return out;
}
async function writeStarfallFile(): Promise<{ ok: boolean; count: number; err?: string }> {
  const { data, error } = await db.from("starfall_passes").select("unit_sub, order_id, nick, start_date, end_date, days, rex_daily")
    .gte("end_date", addDays(wibDate(), -3)).order("start_date");
  if (error) return { ok: false, count: 0, err: "db" };
  const body = JSON.stringify({
    format: 1, updatedAt: new Date().toISOString(), timezone: "Asia/Jakarta", rexPerDay: SF.daily,
    passes: (data || []).map((p) => ({ id: p.unit_sub, order: p.order_id, nick: p.nick, start: p.start_date, end: p.end_date,
      days: p.days, rexDaily: p.rex_daily })),
  }, null, 2);
  try {
    const r = await panel("/files/write?file=" + encodeURIComponent(SF.file), { method: "POST", body, headers: { "Content-Type": "text/plain" } });
    if (r.status !== 204 && r.status !== 200) return { ok: false, count: 0, err: "HTTP " + r.status };
    return { ok: true, count: (data || []).length };
  } catch (e) {
    return { ok: false, count: 0, err: String(e).slice(0, 80) };
  }
}

/* ---------------- leaderboard top up per bulan (WIB) ---------------- */
// akun admin/tes tidak ikut leaderboard publik (nama itu juga tidak boleh tampil di web)
const LB_HIDE = /ziell/i;
const lbCache = new Map<string, { at: number; v: unknown }>();
async function leaderboard(month: string) {
  const now = wibDate().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) month = now;
  const [y, m] = month.split("-").map(Number);
  const back = (Number(now.slice(0, 4)) - y) * 12 + (Number(now.slice(5, 7)) - m);
  if (back < 0 || back > 12) throw new Fail(400, "bad_month");
  const hit = lbCache.get(month);
  if (hit && Date.now() - hit.at < 60000) return hit.v;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const from = new Date(`${month}-01T00:00:00+07:00`).toISOString(), to = new Date(`${next}-01T00:00:00+07:00`).toISOString();
  const { data, error } = await db.from("orders").select("nick, items, item_id, amount, decided_at")
    .eq("status", "sent").gte("decided_at", from).lt("decided_at", to).limit(5000);
  if (error) throw new Fail(500, "db");
  const by = new Map<string, { nick: string; total: number; orders: number; last: string }>();
  for (const o of data || []) {
    if (LB_HIDE.test(String(o.nick))) continue;
    // pakai harga paket (tanpa 3 digit unik)
    const total = itemsOf(o).reduce((a, x) => a + (Number(x.harga) || 0) * (Number(x.qty) || 1), 0) || o.amount;
    const k = String(o.nick).toLowerCase();
    const e = by.get(k) || { nick: o.nick, total: 0, orders: 0, last: "" };
    e.total += total; e.orders++;
    if (String(o.decided_at) > e.last) { e.last = String(o.decided_at); e.nick = o.nick; }
    by.set(k, e);
  }
  const rows = [...by.values()].sort((a, c) => c.total - a.total || a.last.localeCompare(c.last)).slice(0, 20)
    .map((e, i) => ({ rank: i + 1, nick: e.nick, total: e.total, orders: e.orders }));
  const v = { month, current: month === now, players: by.size, rows };
  lbCache.set(month, { at: Date.now(), v });
  return v;
}

/* ---------------- harga (bisa diubah admin) ---------------- */
type PriceRow = { item_id: string; harga: number; rm: number; harga_coret: number | null; rm_coret: number | null; updated_at: string };
async function priceRows(): Promise<Map<string, PriceRow>> {
  const { data, error } = await db.from("topup_prices").select("*");
  if (error) throw new Fail(500, "db");
  return new Map((data || []).map((r) => [r.item_id, { ...r, rm: Number(r.rm), rm_coret: r.rm_coret == null ? null : Number(r.rm_coret) }]));
}
async function catalogNow(): Promise<typeof CATALOG> {
  const m = await priceRows();
  const c: typeof CATALOG = {};
  for (const [k, v] of Object.entries(CATALOG)) {
    const o = m.get(k);
    c[k] = o ? { ...v, harga: o.harga, rm: o.rm } : v;
  }
  return c;
}

/* ---------------- aksi ---------------- */
async function handle(a: string, b: Record<string, any>, ip: string) {
  switch (a) {
    case "create": {
      await limit(ip, "create", 15, 60);
      const typed = String(b.nick || "").trim();
      if (!/^[A-Za-z0-9_.]{3,16}$/.test(typed)) throw new Fail(400, "bad_nick");
      const nick = await joinedName(typed);
      if (!nick) throw new Fail(400, "unknown_nick");
      // keranjang: items [{item, qty}] (lama: satu item)
      const CAT = await catalogNow();
      const raw: { item: string; qty: number }[] = Array.isArray(b.items) ? b.items : [{ item: b.item, qty: 1 }];
      const merged = new Map<string, number>();
      for (const r of raw) {
        const q = Math.floor(Number(r?.qty) || 0);
        if (!CAT[r?.item] || q < 1) throw new Fail(400, "bad_item");
        merged.set(r.item, (merged.get(r.item) || 0) + q);
      }
      if (!merged.size || merged.size > 6) throw new Fail(400, "bad_item");
      const items = [...merged].map(([item, qty]) => {
        if (qty > (CAT[item].maxQty ?? MAX_QTY)) throw new Fail(400, "too_many_qty");
        return { item, nama: CAT[item].nama, qty, harga: CAT[item].harga };
      });
      const nUnits = items.reduce((a, x) => a + x.qty * (CAT[x.item].mod === "starfall" ? 2 : 1), 0);
      if (nUnits > MAX_UNITS) throw new Fail(400, "too_many_qty");
      const total = items.reduce((a, x) => a + x.qty * x.harga, 0);
      const totalRm = Math.round(items.reduce((a, x) => a + x.qty * CAT[x.item].rm, 0) * 100) / 100;
      const single = items.length === 1 && items[0].qty === 1;
      const it = single ? CAT[items[0].item]
        : { mod: "multi", nama: items.map((x) => x.nama + (x.qty > 1 ? " ×" + x.qty : "")).join(" + "), harga: total, rm: totalRm };
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      const { data: used } = await db.from("orders").select("amount")
        .in("status", ["waiting_proof", "pending"]).gte("created_at", since);
      const taken = new Set((used || []).map((x) => x.amount));
      let amount = 0;
      for (let i = 0; i < 50 && !amount; i++) {
        const r = rand(2); const v = it.harga + 1 + ((r[0] << 8 | r[1]) % 999);
        if (!taken.has(v)) amount = v;
      }
      if (!amount) throw new Fail(503, "busy");
      const claim = b64u(rand(18));
      for (let i = 0; i < 5; i++) {
        const id = "EV-" + code(6);
        const units: Unit[] = [];
        const sub = () => units.length ? "EV-" + code(6) : id;
        for (const x of items) for (let k = 0; k < x.qty; k++) {
          if (CAT[x.item].mod === "starfall") {
            // 1.000 Rex = 2 × rex500 (produk yang sudah ada di mod); unit pertama juga kunci hak 30 hari
            units.push({ sub: sub(), mod: "rex500", nama: "Starfall · 1.000 Rex (1/2)", sent: false, pass_code: null, sf: "first" });
            units.push({ sub: sub(), mod: "rex500", nama: "Starfall · 1.000 Rex (2/2)", sent: false, pass_code: null, sf: "part" });
          } else units.push({ sub: sub(), mod: CAT[x.item].mod, nama: x.nama, sent: false, pass_code: null });
        }
        const { error } = await db.from("orders").insert({
          id, claim_hash: await sha256(claim), item_id: single ? items[0].item : "multi", product: it.mod, item_name: it.nama, nick,
          amount, amount_rm: it.rm, cur: b.cur === "rm" ? "rm" : "idr", ip, items, units,
        });
        if (!error) return { order: id, claim, amount, amount_rm: it.rm };
        if (error.code !== "23505") throw new Fail(500, "db");
      }
      throw new Fail(500, "db");
    }
    case "upload_url": {
      const o = await getOrder(b.order, b.claim);
      if (!["waiting_proof", "pending"].includes(o.status)) throw new Fail(409, "closed");
      const ext = ({ "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" } as Record<string, string>)[b.type];
      if (!ext) throw new Fail(400, "bad_type");
      const path = `${o.id}/${code(8)}.${ext}`;
      const { data, error } = await db.storage.from("proofs").createSignedUploadUrl(path);
      if (error) throw new Fail(500, "storage");
      return { url: data.signedUrl, path };
    }
    case "submit": {
      const o = await getOrder(b.order, b.claim);
      if (!["waiting_proof", "pending"].includes(o.status)) throw new Fail(409, "closed");
      const path = String(b.path || "");
      if (!path.startsWith(o.id + "/")) throw new Fail(400, "bad_path");
      const { data: files } = await db.storage.from("proofs").list(o.id);
      if (!files?.some((f) => `${o.id}/${f.name}` === path)) throw new Fail(400, "no_file");
      const first = o.status === "waiting_proof";
      await db.from("orders").update({ status: "pending", proof_path: path, submitted_at: new Date().toISOString() }).eq("id", o.id);
      if (first) {
        const rp = "Rp" + o.amount.toLocaleString("id-ID");
        pushAll({ title: `Order baru ${o.id}`, body: `${o.item_name} · ${rp} · ${o.nick}`, tag: o.id, url: "./#" + o.id })
          .catch((e) => console.error(e));
        await topupLog("new", o);
      }
      return { ok: true };
    }
    case "status":
      return publicView(await getOrder(b.order, b.claim));
    case "lookup": {
      // cek pesanan pakai nama Minecraft: tanpa bukti, catatan, atau kode
      await limit(ip, "lookup", 20, 10);
      const nick = String(b.nick || "").trim();
      if (!/^[A-Za-z0-9_.]{3,16}$/.test(nick)) throw new Fail(400, "bad_nick");
      const since = new Date(Date.now() - 60 * 864e5).toISOString();
      const { data } = await db.from("orders").select("*").ilike("nick", nick.replace(/_/g, "\\_"))
        .gte("created_at", since).order("created_at", { ascending: false }).limit(10);
      return { orders: (data || []).map((o) => publicView(o, false)) };
    }
    case "chat_start": {
      await limit(ip, "chat_start", 6, 60);
      const text = clean(b.text);
      const nick = /^[A-Za-z0-9_.]{3,16}$/.test(String(b.nick || "")) ? String(b.nick) : null;
      const claim = b64u(rand(18));
      const id = "CH-" + code(8);
      await db.from("chats").insert({ id, claim_hash: await sha256(claim), nick, ip, admin_unread: 1 });
      // riwayat dengan bot (maks 6 pasang) supaya admin tahu konteksnya
      const hist = (Array.isArray(b.history) ? b.history : []).slice(-12)
        .filter((m: any) => m && (m.from === "user" || m.from === "bot") && typeof m.text === "string")
        .map((m: any) => ({ chat_id: id, sender: m.from, body: String(m.text).slice(0, 600) }));
      if (hist.length) await db.from("chat_msgs").insert(hist);
      await db.from("chat_msgs").insert({ chat_id: id, sender: "user", body: text });
      chatPush({ id, nick }, text, true);
      return { chat: id, claim };
    }
    case "chat_send": {
      await limit(ip, "chat_send", 40, 10);
      const c = await chatAuth(b.chat, b.claim);
      const text = clean(b.text);
      await db.from("chat_msgs").insert({ chat_id: c.id, sender: "user", body: text });
      await db.from("chats").update({ last_at: new Date().toISOString(), admin_unread: (c.admin_unread || 0) + 1, closed: false }).eq("id", c.id);
      await chatPush(c, text, (c.admin_unread || 0) === 0);
      return { ok: true };
    }
    case "chat_poll": {
      const c = await chatAuth(b.chat, b.claim);
      const { data } = await db.from("chat_msgs").select("id, sender, body, at").eq("chat_id", c.id)
        .gt("id", Number(b.after) || 0).order("id").limit(100);
      return { msgs: data || [], closed: c.closed };
    }
    case "players": {
      // saran nama: minimal 2 huruf, maks 6 hasil, supaya daftar pemain tidak bocor semua
      await limit(ip, "players", 80, 10);
      const q = String(b.q || "").trim().toLowerCase();
      if (!/^[a-z0-9_.]{2,16}$/.test(q)) return { names: [], known: null };
      const all = await players();
      if (!all) return { names: [], known: null };
      const names = all.filter((n) => n.toLowerCase().startsWith(q)).slice(0, 6);
      return { names, known: all.some((n) => n.toLowerCase() === q) };
    }

    /* ---------- admin ---------- */
    case "login": {
      await limit(ip, "login", 8, 15);
      if (!PASS()) throw new Fail(500, "admin_pass_missing");
      if (!same(await sha256(String(b.pass || "")), await sha256(PASS()))) throw new Fail(401, "wrong");
      return { token: await makeToken() };
    }
    case "list": {
      await checkAdmin(b.token);
      let q = db.from("orders").select("*").order("created_at", { ascending: false }).limit(100);
      if (b.filter === "open") q = q.in("status", ["pending", "failed"]);
      const { data } = await q;
      const rows = await Promise.all((data || []).map(async (o) => {
        let proof = null;
        if (o.proof_path) proof = (await db.storage.from("proofs").createSignedUrl(o.proof_path, 3600)).data?.signedUrl || null;
        const { claim_hash: _c, ip: _i, ...rest } = o;
        return { ...rest, proof };
      }));
      const { data: cu } = await db.from("chats").select("admin_unread").gt("admin_unread", 0);
      return { orders: rows, panel: !!Deno.env.get("PANEL_KEY"), chat_unread: (cu || []).length };
    }
    case "approve": {
      await checkAdmin(b.token);
      const { data: o } = await db.from("orders").select("*").eq("id", b.order).maybeSingle();
      if (!o) throw new Fail(404, "not_found");
      if (o.status === "sent") return { ok: true, already: true, pass_code: o.pass_code };
      const units = unitsOf(o);
      const todo = units.filter((u) => !u.sent);
      const save = (extra: Record<string, unknown>) =>
        db.from("orders").update({ units: o.units ? units : null, ...extra }).eq("id", o.id);
      // kirim satu command per unit; mod idempoten per nomor (sub), jadi aman diulang
      for (const u of todo) {
        const r = await panel("/command", { method: "POST", body: JSON.stringify({ command: `topup kirim ${o.nick} ${u.mod} ${u.sub}` }) });
        if (r.status !== 204) {
          const t = (await r.text()).slice(0, 300);
          await save({ status: "failed", panel_result: `HTTP ${r.status} ${t}` });
          await topupLog("failed", o, `Server tidak menerima command (HTTP ${r.status})`);
          throw new Fail(502, r.status === 502 || r.status === 409 ? "server_offline" : "panel_" + r.status);
        }
        if (todo.length > 1) await new Promise((res) => setTimeout(res, 250));
      }
      for (let i = 0; i < 6 && units.some((u) => !u.sent); i++) {
        await new Promise((res) => setTimeout(res, 1500));
        const codes = await readCodes();
        if (!codes) continue;
        for (const u of units) if (!u.sent && codes[u.sub]) { u.sent = true; u.pass_code = codes[u.sub].passCode || null; }
      }
      const left = units.filter((u) => !u.sent).length;
      if (left) {
        await save({ status: "failed", panel_result: `Server menerima command, tapi mod belum mencatat ${left} dari ${units.length} item. ` +
          "Pastikan mod 1.1.4 terpasang, lalu tekan Coba lagi (item yang sudah masuk tidak dikirim dua kali)." });
        await topupLog("failed", o, `Mod belum mencatat ${left} dari ${units.length} item`);
        throw new Fail(502, "not_confirmed");
      }
      const pass_code = units.map((u) => u.pass_code).filter(Boolean).join(", ") || null;
      let res = `${units.length} item tercatat di codes.json`, starfall: Record<string, unknown> | null = null;
      if (units.some((u) => u.sf === "first")) {
        try {
          const added = await grantStarfall(o, units);
          const w = await writeStarfallFile();
          starfall = { passes: added, file: w.ok };
          res += added.length ? ` · Starfall ${added.map((p) => p.start_date + " s/d " + p.end_date).join(", ")}` : "";
          if (!w.ok) res += ` · file starfall.json GAGAL ditulis (${w.err}); tekan Sinkron Starfall`;
        } catch (e) {
          console.error("starfall", e);
          starfall = { passes: [], file: false };
          res += " · hak Starfall GAGAL dicatat; tekan Sinkron Starfall";
        }
      }
      await save({ status: "sent", decided_at: new Date().toISOString(), pass_code, panel_result: res });
      await topupLog("sent", o, starfall ? res : undefined);
      return { ok: true, pass_code, units: units.length, starfall };
    }
    case "fulfill_manual": {
      // staff udah kirim sendiri lewat command Minecraft: tutup order TANPA kirim command ke server
      await checkAdmin(b.token);
      const by = String(b.by || "").trim().slice(0, 40);
      if (!by) throw new Fail(400, "need_name");
      const { data: o } = await db.from("orders").select("*").eq("id", b.order).maybeSingle();
      if (!o) throw new Fail(404, "not_found");
      if (o.status === "sent") return { ok: true, already: true };
      if (!["waiting_proof", "pending", "failed"].includes(o.status)) throw new Fail(409, "closed");
      const units = unitsOf(o);
      for (const u of units) u.sent = true;
      const note = String(b.note || "").trim().slice(0, 200);
      let res = `Dikirim manual lewat command Minecraft oleh ${by}` + (note ? `: ${note}` : "");
      let starfall: Record<string, unknown> | null = null;
      if (units.some((u) => u.sf === "first")) {
        // hak harian Starfall tetap dicatat; file di server ditulis kalau server lagi nyala
        try {
          const added = await grantStarfall(o, units);
          const w = await writeStarfallFile();
          starfall = { passes: added, file: w.ok };
          if (!w.ok) res += " · file starfall.json belum ditulis; tekan Sinkron Starfall pas server nyala";
        } catch (e) {
          console.error("starfall", e);
          starfall = { passes: [], file: false };
          res += " · hak Starfall GAGAL dicatat; tekan Sinkron Starfall";
        }
      }
      const now = new Date().toISOString();
      const { data: upd } = await db.from("orders").update({
        units: o.units ? units : null, status: "sent", decided_at: now, panel_result: res,
        fulfilled_manually: true, fulfilled_by: by, fulfilled_at: now,
      }).eq("id", o.id).in("status", ["waiting_proof", "pending", "failed"]).select("id");
      if (!upd?.length) return { ok: true, already: true };
      await topupLog("manual", o, res);
      return { ok: true, starfall };
    }
    case "reject": {
      await checkAdmin(b.token);
      const note = String(b.note || "").slice(0, 200);
      const { data: rj } = await db.from("orders").update({ status: "rejected", note, decided_at: new Date().toISOString() })
        .eq("id", b.order).select("*");
      if (rj?.[0]) await topupLog("reject", rj[0], note || undefined);
      return { ok: true };
    }
    case "chat_list": {
      await checkAdmin(b.token);
      const { data } = await db.from("chats").select("id, nick, created_at, last_at, admin_unread, closed")
        .order("last_at", { ascending: false }).limit(50);
      const rows = await Promise.all((data || []).map(async (c) => {
        const { data: m } = await db.from("chat_msgs").select("sender, body").eq("chat_id", c.id).order("id", { ascending: false }).limit(1);
        return { ...c, last: m?.[0] || null };
      }));
      return { chats: rows };
    }
    case "chat_get": {
      await checkAdmin(b.token);
      const { data: c } = await db.from("chats").select("id, nick, created_at, closed").eq("id", b.chat).maybeSingle();
      if (!c) throw new Fail(404, "not_found");
      const { data } = await db.from("chat_msgs").select("id, sender, body, at").eq("chat_id", c.id).order("id").limit(300);
      await db.from("chats").update({ admin_unread: 0 }).eq("id", c.id);
      return { chat: c, msgs: data || [] };
    }
    case "chat_reply": {
      await checkAdmin(b.token);
      const text = clean(b.text);
      const { data: c } = await db.from("chats").select("id").eq("id", b.chat).maybeSingle();
      if (!c) throw new Fail(404, "not_found");
      await db.from("chat_msgs").insert({ chat_id: c.id, sender: "admin", body: text });
      await db.from("chats").update({ last_at: new Date().toISOString(), admin_unread: 0, pushed_at: null, closed: false }).eq("id", c.id);
      return { ok: true };
    }
    case "chat_close": {
      await checkAdmin(b.token);
      await db.from("chats").update({ closed: true, admin_unread: 0 }).eq("id", b.chat);
      return { ok: true };
    }
    case "starfall_list": {
      await checkAdmin(b.token);
      const { data } = await db.from("starfall_passes").select("unit_sub, order_id, nick, start_date, end_date, days, rex_daily, created_at")
        .gte("end_date", addDays(wibDate(), -7)).order("end_date", { ascending: true }).limit(200);
      return { passes: data || [], today: wibDate() };
    }
    case "starfall_sync": {
      // tambal hak dari order terkirim yang belum tercatat, lalu tulis ulang file di server
      await checkAdmin(b.token);
      const since = new Date(Date.now() - 120 * 864e5).toISOString();
      const { data } = await db.from("orders").select("*").eq("status", "sent").gte("decided_at", since);
      let added = 0;
      for (const o of (data || []).sort((a, c) => String(a.decided_at).localeCompare(String(c.decided_at))))
        if (unitsOf(o).some((u) => u.sf === "first")) added += (await grantStarfall(o, unitsOf(o))).length;
      const w = await writeStarfallFile();
      if (!w.ok) throw new Fail(502, "starfall_file");
      return { ok: true, added, written: w.count };
    }
    case "prices": {
      const m = await priceRows();
      const items: Record<string, { harga: number; rm: number; harga_coret: number | null; rm_coret: number | null }> = {};
      for (const [k, o] of m) if (CATALOG[k]) items[k] = { harga: o.harga, rm: o.rm, harga_coret: o.harga_coret, rm_coret: o.rm_coret };
      return { items };
    }
    case "prices_admin": {
      await checkAdmin(b.token);
      const m = await priceRows();
      return { items: Object.entries(CATALOG).map(([id, v]) => ({ id, nama: v.nama, base: { harga: v.harga, rm: v.rm }, now: m.get(id) || null })) };
    }
    case "prices_set": {
      await checkAdmin(b.token);
      const id = String(b.item || "");
      if (!CATALOG[id]) throw new Fail(400, "bad_item");
      if (b.reset) {
        const { error } = await db.from("topup_prices").delete().eq("item_id", id);
        if (error) throw new Fail(500, "db");
        return { ok: true, reset: true };
      }
      const int = (v: unknown) => v === null || v === "" || v === undefined ? null : Math.round(Number(v));
      const dec = (v: unknown) => v === null || v === "" || v === undefined ? null : Math.round(Number(v) * 100) / 100;
      const row = { item_id: id, harga: int(b.harga), rm: dec(b.rm), harga_coret: int(b.harga_coret), rm_coret: dec(b.rm_coret), updated_at: new Date().toISOString() };
      if (!row.harga || !Number.isFinite(row.harga) || row.harga < 1000 || row.harga > 10000000) throw new Fail(400, "bad_price");
      if (!row.rm || !Number.isFinite(row.rm) || row.rm <= 0 || row.rm > 5000) throw new Fail(400, "bad_price");
      if (row.harga_coret !== null && !(row.harga_coret > row.harga)) throw new Fail(400, "bad_coret");
      if (row.rm_coret !== null && !(row.rm_coret > row.rm)) throw new Fail(400, "bad_coret");
      const { error } = await db.from("topup_prices").upsert(row);
      if (error) throw new Fail(500, "db");
      return { ok: true };
    }
    case "leaderboard": {
      await limit(ip, "leaderboard", 60, 10);
      return await leaderboard(String(b.month || ""));
    }
    case "vapid": {
      await checkAdmin(b.token);
      return { key: await webpush.exportApplicationServerKey(await vapid()) };
    }
    case "push_sub": {
      await checkAdmin(b.token);
      const s = b.sub;
      if (!s?.endpoint || !s?.keys?.p256dh || !s?.keys?.auth) throw new Fail(400, "bad_sub");
      await db.from("push_subs").upsert({ endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth });
      return { ok: true };
    }
    case "push_test": {
      await checkAdmin(b.token);
      return { sent: await pushAll({ title: "Tes notifikasi Evanthe", body: "Notifikasi order baru sudah aktif ✽", tag: "test" }) };
    }
  }
  throw new Fail(400, "bad_action");
}

Deno.serve(async (req) => {
  const h = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return new Response("POST only", { status: 405, headers: h });
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "?";
  try {
    const body = await req.json();
    const out = await handle(String(body.action || ""), body, ip);
    return new Response(JSON.stringify(out), { headers: { ...h, "Content-Type": "application/json" } });
  } catch (e) {
    const st = e instanceof Fail ? e.status : 500;
    if (!(e instanceof Fail)) console.error(e);
    return new Response(JSON.stringify({ error: e instanceof Fail ? e.message : "server" }),
      { status: st, headers: { ...h, "Content-Type": "application/json" } });
  }
});
