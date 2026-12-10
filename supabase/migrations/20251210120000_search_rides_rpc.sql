-- Find Ride search in one round trip: text match, seat availability, and public driver info.

create extension if not exists pg_trgm with schema extensions;

create index if not exists rides_from_short_trgm_idx
  on public.rides using gin (from_short extensions.gin_trgm_ops);
create index if not exists rides_from_address_trgm_idx
  on public.rides using gin (from_address extensions.gin_trgm_ops);
create index if not exists rides_to_short_trgm_idx
  on public.rides using gin (to_short extensions.gin_trgm_ops);
create index if not exists rides_to_address_trgm_idx
  on public.rides using gin (to_address extensions.gin_trgm_ops);

create index if not exists rides_active_depart_at_idx
  on public.rides (depart_at)
  where status = 'active';

create index if not exists bookings_ride_seat_holding_idx
  on public.bookings (ride_id)
  where status in ('confirmed', 'started');

-- Security definer so seat counts include every passenger's bookings, not only the caller's.
create or replace function public.search_rides(
  p_from text,
  p_to text,
  p_limit integer default 50
)
returns table (
  id uuid,
  posted_by uuid,
  from_address text,
  from_short text,
  from_lat double precision,
  from_lng double precision,
  to_address text,
  to_short text,
  to_lat double precision,
  to_lng double precision,
  depart_at timestamptz,
  seats integer,
  price_rwf integer,
  note text,
  status text,
  created_at timestamptz,
  driver_display_name text,
  driver_verified boolean,
  driver_car_model text,
  driver_car_color text
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with q as (
    select
      '%' || replace(replace(replace(trim(coalesce(p_from, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' as from_pat,
      '%' || replace(replace(replace(trim(coalesce(p_to, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' as to_pat
  )
  select
    r.id,
    r.posted_by,
    r.from_address,
    r.from_short,
    r.from_lat,
    r.from_lng,
    r.to_address,
    r.to_short,
    r.to_lat,
    r.to_lng,
    r.depart_at,
    r.seats,
    r.price_rwf,
    r.note,
    r.status,
    r.created_at,
    case
      when dv.user_id is null then null
      else coalesce(nullif(split_part(trim(coalesce(p.full_name, '')), ' ', 1), ''), 'WeShare Driver')
    end,
    dv.user_id is not null,
    dv.car_model,
    dv.car_color
  from public.rides r
  cross join q
  left join public.driver_verifications dv
    on dv.user_id = r.posted_by and dv.status = 'approved'
  left join public.profiles p
    on p.id = dv.user_id
  where r.status = 'active'
    and r.depart_at >= now()
    and (r.from_short ilike q.from_pat or r.from_address ilike q.from_pat)
    and (r.to_short ilike q.to_pat or r.to_address ilike q.to_pat)
    and coalesce((
      select sum(b.seats)
      from public.bookings b
      where b.ride_id = r.id
        and b.status in ('confirmed', 'started')
    ), 0) < r.seats
  order by r.depart_at asc
  limit least(greatest(coalesce(p_limit, 50), 1), 200);
$$;

revoke all on function public.search_rides(text, text, integer) from public;
grant execute on function public.search_rides(text, text, integer) to anon, authenticated;
