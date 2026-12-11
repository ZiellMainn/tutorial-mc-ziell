-- Keranjang (beberapa item + jumlah per order) dan Live Chat ke admin.
-- units: [{ sub: "EV-XXXXXX", mod: "rex500", nama: "500 Rex", sent: false, pass_code: null }]
--   tiap unit dikirim sebagai satu `topup kirim <nick> <mod> <sub>` (mod idempoten per sub).
alter table public.orders add column if not exists items jsonb;   -- [{item, nama, qty, harga}]
alter table public.orders add column if not exists units jsonb;
create index if not exists orders_nick_idx on public.orders (lower(nick), created_at desc);

create table if not exists public.chats (
  id           text primary key,                 -- CH-XXXXXXXX
  claim_hash   text not null,
  nick         text,
  ip           text,
  created_at   timestamptz not null default now(),
  last_at      timestamptz not null default now(),
  admin_unread integer not null default 0,
  closed       boolean not null default false,
  pushed_at    timestamptz
);
create index if not exists chats_last_idx on public.chats (last_at desc);
alter table public.chats enable row level security;

create table if not exists public.chat_msgs (
  id       bigint generated always as identity primary key,
  chat_id  text not null references public.chats(id) on delete cascade,
  sender   text not null check (sender in ('user','admin','bot')),
  body     text not null,
  at       timestamptz not null default now()
);
create index if not exists chat_msgs_idx on public.chat_msgs (chat_id, id);
alter table public.chat_msgs enable row level security;
