// Edge function "topup" — pesanan Top up Evanthe (QRIS + bukti bayar + Acc admin)
// ---------------------------------------------------------------------------
// Aksi publik  : create, upload_url, submit, status, players
// Aksi admin   : login, list, approve, reject, vapid, push_sub, push_test
// Secrets (isi di dashboard Supabase → Edge Functions → Secrets):
//   ADMIN_PASS   password halaman admin
//   PANEL_KEY    API key client Pterodactyl (ptlc_...)
//   PANEL_URL    opsional, default https://panel.zknesia.my.id
//   PANEL_SERVER opsional, default e3df5790
// SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY otomatis tersedia.
import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

const CATALOG: Record<string, { mod: string; nama: string; harga: number; rm: number }> = {
  "rex-500":      { mod: "rex500",  nama: "500 Rex",             harga: 15000,  rm: 3.5 },
  "rex-1200":     { mod: "rex1200", nama: "1.200 Rex",           harga: 29000,  rm: 6.9 },
  "rex-3200":     { mod: "rex3200", nama: "3.200 Rex",           harga: 69000,  rm: 15.9 },
  "rex-6800":     { mod: "rex6800", nama: "6.800 Rex",           harga: 139000, rm: 31.9 },
  "pass-premium": { mod: "pass",    nama: "Battle Pass Premium", harga: 79000,  rm: 17.9 },
  "bundle-start": { mod: "starter", nama: "Starter Bundle",      harga: 99000,  rm: 22.5 },
};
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
  const base = (Deno.env.get("PANEL_URL") || "https://panel.zknesia.my.id").replace(/\/$/, "");
  const sid = Deno.env.get("PANEL_SERVER") || "e3df5790";
  return fetch(`${base}/api/client/servers/${sid}${path}`, {
    ...init,
    headers: { "Authorization": `Bearer ${key}`, "Accept": "application/json", "Content-Type": "application/json", ...(init.headers || {}) },
  });
}
async function readCodes(order: string) {
  const r = await panel("/files/contents?file=" + encodeURIComponent("/world/ziellskills/gacha/codes.json"));
  if (!r.ok) return null;
  try { const j = JSON.parse(await r.text()); return j[order] || null; } catch { return null; }
}

/* daftar pemain yang pernah join (usercache.json), di-cache 10 menit */
let playerCache: { at: number; names: string[] } | null = null;
async function players(): Promise<string[] | null> {
  if (playerCache && Date.now() - playerCache.at < 600000) return playerCache.names;
  const { data } = await db.from("config").select("value, updated_at").eq("key", "players").maybeSingle();
  if (data && Date.now() - new Date(data.updated_at).getTime() < 600000) {
    playerCache = { at: new Date(data.updated_at).getTime(), names: data.value as string[] };
    return playerCache.names;
  }
  if (!Deno.env.get("PANEL_KEY")) return (data?.value as string[]) || null;
  try {
    const r = await panel("/files/contents?file=" + encodeURIComponent("/usercache.json"));
    if (!r.ok) return (data?.value as string[]) || null;
    const list = JSON.parse(await r.text()) as { name: string }[];
    const names = [...new Set(list.map((x) => x.name).filter((n) => typeof n === "string"))].sort((a, b) => a.localeCompare(b));
    await db.from("config").upsert({ key: "players", value: names, updated_at: new Date().toISOString() });
    playerCache = { at: Date.now(), names };
    return names;
  } catch {
    return (data?.value as string[]) || null;
  }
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

/* ---------------- helpers ---------------- */
async function getOrder(id: string, claim: string) {
  if (!/^EV-[A-Z2-9]{6}$/.test(id || "") || !claim) throw new Fail(404, "not_found");
  const { data } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (!data || !same(data.claim_hash, await sha256(claim))) throw new Fail(404, "not_found");
  return data;
}
function publicView(o: Record<string, unknown>) {
  return { order: o.id, status: o.status, nick: o.nick, item: o.item_name, amount: o.amount, amount_rm: o.amount_rm,
    note: o.status === "rejected" ? o.note : null, pass_code: o.status === "sent" ? o.pass_code : null };
}

/* ---------------- aksi ---------------- */
async function handle(a: string, b: Record<string, any>, ip: string) {
  switch (a) {
    case "create": {
      await limit(ip, "create", 15, 60);
      const it = CATALOG[b.item];
      const nick = String(b.nick || "").trim();
      if (!it) throw new Fail(400, "bad_item");
      if (!/^[A-Za-z0-9_.]{3,16}$/.test(nick)) throw new Fail(400, "bad_nick");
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
        const { error } = await db.from("orders").insert({
          id, claim_hash: await sha256(claim), item_id: b.item, product: it.mod, item_name: it.nama, nick,
          amount, amount_rm: it.rm, cur: b.cur === "rm" ? "rm" : "idr", ip,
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
      }
      return { ok: true };
    }
    case "status":
      return publicView(await getOrder(b.order, b.claim));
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
      return { orders: rows, panel: !!Deno.env.get("PANEL_KEY") };
    }
    case "approve": {
      await checkAdmin(b.token);
      const { data: o } = await db.from("orders").select("*").eq("id", b.order).maybeSingle();
      if (!o) throw new Fail(404, "not_found");
      if (o.status === "sent") return { ok: true, already: true, pass_code: o.pass_code };
      const cmd = `topup kirim ${o.nick} ${o.product} ${o.id}`;
      const r = await panel("/command", { method: "POST", body: JSON.stringify({ command: cmd }) });
      if (r.status !== 204) {
        const t = (await r.text()).slice(0, 300);
        await db.from("orders").update({ status: "failed", panel_result: `HTTP ${r.status} ${t}` }).eq("id", o.id);
        throw new Fail(502, r.status === 502 || r.status === 409 ? "server_offline" : "panel_" + r.status);
      }
      let entry = null;
      for (let i = 0; i < 6 && !entry; i++) { await new Promise((res) => setTimeout(res, 1500)); entry = await readCodes(o.id); }
      if (!entry) {
        await db.from("orders").update({ status: "failed",
          panel_result: "Server menerima command, tapi mod belum mencatat order ini. Pastikan mod 1.1.4 sudah terpasang, lalu coba lagi." }).eq("id", o.id);
        throw new Fail(502, "not_confirmed");
      }
      const pass_code = entry.passCode || null;
      await db.from("orders").update({
        status: "sent", decided_at: new Date().toISOString(), pass_code, panel_result: `codes.json: ${entry.status}`,
      }).eq("id", o.id);
      return { ok: true, entry, pass_code, cmd };
    }
    case "reject": {
      await checkAdmin(b.token);
      await db.from("orders").update({ status: "rejected", note: String(b.note || "").slice(0, 200), decided_at: new Date().toISOString() })
        .eq("id", b.order);
      return { ok: true };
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
