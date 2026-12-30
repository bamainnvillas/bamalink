-- Update statistik: klik Traveloka & tiket.com ikut dihitung sebagai booking.
-- Jalankan sekali di Supabase > SQL Editor (aman dijalankan ulang).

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
                              count(*) filter (where type = 'click' and label like 'book\_%') b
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
