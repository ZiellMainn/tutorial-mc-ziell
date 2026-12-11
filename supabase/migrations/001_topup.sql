-- Top up Evanthe: pesanan + bukti bayar. Semua akses lewat edge function "topup"
-- (service role). Tabel dikunci RLS tanpa policy, jadi kunci publik tidak bisa baca.
create table if not exists public.orders (
  id            text primary key,              -- EV-XXXXXX
  claim_hash    text not null,                 -- sha256 token rahasia milik pembeli
  item_id       text not null,
  product       text not null,                 -- pass, rex500, ... (produk di mod)
  item_name     text not null,
  nick          text not null,
  amount        integer not null,              -- rupiah, sudah + digit unik
  amount_rm     numeric(8,2),
  cur           text not null default 'idr',
  status        text not null default 'waiting_proof'
                check (status in ('waiting_proof','pending','sent','rejected','failed')),
  proof_path    text,
  note          text,
  pass_code     text,
  panel_result  text,
  ip            text,
  created_at    timestamptz not null default now(),
  submitted_at  timestamptz,
  decided_at    timestamptz
);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
create index if not exists orders_amount_idx on public.orders (amount, created_at desc);
alter table public.orders enable row level security;

create table if not exists public.hits (
  ip   text not null,
  kind text not null,
  at   timestamptz not null default now()
);
create index if not exists hits_idx on public.hits (kind, ip, at desc);
alter table public.hits enable row level security;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 5242880,
        array['image/png','image/jpeg','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

create table if not exists public.push_subs (
  endpoint text primary key, p256dh text not null, auth text not null, created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create table if not exists public.config (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
alter table public.config enable row level security;
