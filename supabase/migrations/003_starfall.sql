-- Starfall: daily pass 30 hari (79K). Saat order Starfall di-Acc, pemain langsung dapat
-- 1.000 Rex (2 × topup kirim rex500), lalu satu baris di sini = hak 150 Rex/hari selama 30 hari.
-- Tabel ini sumber kebenaran; edge function "topup" menulis salinannya ke server di
-- /world/ziellskills/starfall.json supaya mod bisa membaca saat pemain login (lihat STARFALL.md).
create table if not exists public.starfall_passes (
  id          bigint generated always as identity primary key,
  unit_sub    text not null unique,                  -- nomor unit EV-XXXXXX (kunci idempoten)
  order_id    text not null references public.orders(id),
  nick        text not null,                         -- nama Minecraft persis seperti di order
  start_date  date not null,                         -- hari ke-1 (tanggal WIB)
  end_date    date not null,                         -- hari terakhir, inklusif
  days        integer not null default 30,
  rex_first   integer not null default 1000,
  rex_daily   integer not null default 150,
  created_at  timestamptz not null default now()
);
create index if not exists starfall_nick_idx on public.starfall_passes (lower(nick), end_date desc);
create index if not exists starfall_end_idx on public.starfall_passes (end_date);
alter table public.starfall_passes enable row level security;
comment on table public.starfall_passes is 'Hak Starfall (150 Rex/hari, 30 hari) per pemain. Hanya diakses Edge Function topup.';

-- leaderboard top up bulanan membaca order terkirim per bulan konfirmasi
create index if not exists orders_decided_idx on public.orders (status, decided_at);
