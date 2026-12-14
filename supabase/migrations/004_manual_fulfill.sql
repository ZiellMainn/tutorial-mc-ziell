-- Tandai order "udah dikirim manual lewat command Minecraft" (misal pas server down dan Acc otomatis gagal).
-- Order tetap jadi status 'sent' (ikut leaderboard, /order di Discord, halaman cek order),
-- tapi tidak ada command yang dikirim ke server oleh edge function.
alter table public.orders add column if not exists fulfilled_manually boolean not null default false;
alter table public.orders add column if not exists fulfilled_by text;          -- nama staff yang centang
alter table public.orders add column if not exists fulfilled_at timestamptz;   -- kapan dicentang
