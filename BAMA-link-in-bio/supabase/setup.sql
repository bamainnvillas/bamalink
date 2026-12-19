-- =====================================================================
-- BAMA Inn & Villas — setup database Supabase
-- Cara pakai: Supabase > SQL Editor > New query > tempel semua isi file ini > Run.
-- Aman dijalankan ulang.
-- PENTING: ganti email di bagian paling bawah dengan email admin BAMA.
-- =====================================================================

-- 1) Daftar admin (hanya email di tabel ini yang boleh mengubah konten & melihat statistik)
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- tidak ada policy: tabel ini hanya bisa diubah dari SQL Editor / dashboard

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) Konten halaman (satu baris, berisi JSON)
create table if not exists public.site_content (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;

drop policy if exists "content: semua bisa baca" on public.site_content;
create policy "content: semua bisa baca" on public.site_content
  for select using (true);

drop policy if exists "content: admin tambah" on public.site_content;
create policy "content: admin tambah" on public.site_content
  for insert to authenticated with check (public.is_admin());

drop policy if exists "content: admin ubah" on public.site_content;
create policy "content: admin ubah" on public.site_content
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

-- 3) Catatan kunjungan & klik (anonim)
create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type text not null check (type in ('view', 'click')),
  label text check (char_length(label) <= 80),
  lang text check (char_length(lang) <= 5),
  visitor text check (char_length(visitor) <= 64),
  referrer text check (char_length(referrer) <= 200),
  device text check (char_length(device) <= 10)
);
create index if not exists events_created_at_idx on public.events (created_at);
alter table public.events enable row level security;

drop policy if exists "events: siapa pun boleh mencatat" on public.events;
create policy "events: siapa pun boleh mencatat" on public.events
  for insert to anon, authenticated with check (true);

drop policy if exists "events: admin boleh baca" on public.events;
create policy "events: admin boleh baca" on public.events
  for select to authenticated using (public.is_admin());

grant insert on public.events to anon, authenticated;
grant select on public.events to authenticated;

-- 4) Ringkasan statistik untuk halaman admin
create or replace function public.site_stats(p_days int default 30)
returns jsonb
language plpgsql stable security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(p_days, 1));
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;

  select jsonb_build_object(
    'views',    (select count(*) from events where type = 'view' and created_at >= since),
    'visitors', (select count(distinct visitor) from events where type = 'view' and created_at >= since),
    'clicks',   (select coalesce(jsonb_object_agg(label, n), '{}'::jsonb)
                 from (select label, count(*) n from events
                       where type = 'click' and created_at >= since group by label) x),
    'daily',    (select coalesce(jsonb_agg(jsonb_build_object('d', d, 'views', v, 'bookings', b) order by d), '[]'::jsonb)
                 from (select (created_at at time zone 'Asia/Jakarta')::date d,
                              count(*) filter (where type = 'view') v,
                              count(*) filter (where type = 'click' and label in ('book_whatsapp', 'book_agoda', 'book_airbnb')) b
                       from events where created_at >= since group by 1) y),
    'devices',  (select coalesce(jsonb_object_agg(coalesce(device, '-'), n), '{}'::jsonb)
                 from (select device, count(*) n from events
                       where type = 'view' and created_at >= since group by device) z),
    'langs',    (select coalesce(jsonb_object_agg(coalesce(lang, '-'), n), '{}'::jsonb)
                 from (select lang, count(*) n from events
                       where type = 'view' and created_at >= since group by lang) w),
    'referrers',(select coalesce(jsonb_agg(jsonb_build_object('r', r, 'n', n) order by n desc), '[]'::jsonb)
                 from (select coalesce(nullif(referrer, ''), 'direct') r, count(*) n from events
                       where type = 'view' and created_at >= since group by 1 order by 2 desc limit 8) q)
  ) into result;

  return result;
end;
$$;
revoke execute on function public.site_stats(int) from public, anon;
grant execute on function public.site_stats(int) to authenticated;

-- 5) Penyimpanan foto (bucket publik "photos")
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do update set public = true;

drop policy if exists "photos: semua bisa lihat" on storage.objects;
create policy "photos: semua bisa lihat" on storage.objects
  for select using (bucket_id = 'photos');

drop policy if exists "photos: admin upload" on storage.objects;
create policy "photos: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());

drop policy if exists "photos: admin ubah" on storage.objects;
create policy "photos: admin ubah" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and public.is_admin());

drop policy if exists "photos: admin hapus" on storage.objects;
create policy "photos: admin hapus" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- 6) Email admin — GANTI dengan email yang dipakai login admin
insert into public.admins (email) values ('admin@ganti-dengan-email-bama.com')
on conflict do nothing;
