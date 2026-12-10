-- Passenger → driver ride reviews (1–5 stars + optional comment), moderated in the web admin.

create table if not exists public.ride_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  ride_id uuid not null references public.rides (id) on delete cascade,
  driver_id uuid not null references public.profiles (id) on delete cascade,
  passenger_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  hidden boolean not null default false,
  hidden_reason text,
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists ride_reviews_driver_visible_idx
  on public.ride_reviews (driver_id)
  where hidden = false;
create index if not exists ride_reviews_passenger_idx
  on public.ride_reviews (passenger_id);
create index if not exists ride_reviews_created_at_idx
  on public.ride_reviews (created_at desc);

alter table public.ride_reviews enable row level security;

-- Inserts go through submit_ride_review(); the web admin uses the service role.
drop policy if exists "Passengers read own reviews" on public.ride_reviews;
create policy "Passengers read own reviews"
  on public.ride_reviews
  for select
  to authenticated
  using (passenger_id = auth.uid());

create or replace function public.submit_ride_review(
  p_booking_id uuid,
  p_rating integer,
  p_comment text default null
)
returns uuid
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_booking record;
  v_comment text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to rate your driver.';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5 stars.';
  end if;

  v_comment := nullif(trim(coalesce(p_comment, '')), '');
  if v_comment is not null and char_length(v_comment) > 500 then
    raise exception 'Comment must be 500 characters or fewer.';
  end if;

  select b.id, b.ride_id, b.passenger_id, b.status, r.posted_by
  into v_booking
  from public.bookings b
  join public.rides r on r.id = b.ride_id
  where b.id = p_booking_id;

  if not found or v_booking.passenger_id <> auth.uid() then
    raise exception 'Booking not found.';
  end if;

  if v_booking.status <> 'completed' then
    raise exception 'You can rate your driver once the trip is complete.';
  end if;

  insert into public.ride_reviews (booking_id, ride_id, driver_id, passenger_id, rating, comment)
  values (v_booking.id, v_booking.ride_id, v_booking.posted_by, v_booking.passenger_id, p_rating, v_comment)
  on conflict (booking_id) do nothing
  returning id into v_id;

  if v_id is null then
    raise exception 'You already rated this trip.';
  end if;

  return v_id;
end;
$$;

revoke all on function public.submit_ride_review(uuid, integer, text) from public;
grant execute on function public.submit_ride_review(uuid, integer, text) to authenticated;

-- Public rating summary: average is withheld until a driver has at least 3 visible ratings.
create or replace function public.driver_rating_stats(p_driver_ids uuid[])
returns table (
  driver_id uuid,
  avg_rating numeric,
  rating_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    rv.driver_id,
    case when count(*) >= 3 then round(avg(rv.rating)::numeric, 1) end,
    count(*)::integer
  from public.ride_reviews rv
  where rv.hidden = false
    and rv.driver_id = any (p_driver_ids)
  group by rv.driver_id;
$$;

revoke all on function public.driver_rating_stats(uuid[]) from public;
grant execute on function public.driver_rating_stats(uuid[]) to anon, authenticated;

-- Return types change, so these must be dropped before being recreated.
drop function if exists public.get_public_driver_summaries(uuid[]);
create function public.get_public_driver_summaries(p_driver_ids uuid[])
returns table (
  driver_id uuid,
  display_name text,
  driver_verified boolean,
  car_model text,
  car_color text,
  avg_rating numeric,
  rating_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    case
      when trim(coalesce(p.full_name, '')) = '' then 'WeShare Driver'
      else split_part(trim(p.full_name), ' ', 1)
    end,
    dv.status = 'approved',
    dv.car_model,
    dv.car_color,
    rs.avg_rating,
    coalesce(rs.rating_count, 0)
  from public.profiles p
  inner join public.driver_verifications dv on dv.user_id = p.id and dv.status = 'approved'
  left join public.driver_rating_stats(p_driver_ids) rs on rs.driver_id = p.id
  where p.id = any (p_driver_ids);
$$;

revoke all on function public.get_public_driver_summaries(uuid[]) from public;
grant execute on function public.get_public_driver_summaries(uuid[]) to anon, authenticated;

create or replace function public.get_driver_booking_details(p_driver_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result json;
begin
  if auth.uid() is null then
    return null;
  end if;

  if not public.passenger_has_active_booking_with_driver(p_driver_id) then
    return null;
  end if;

  select json_build_object(
    'driver_id', p.id,
    'display_name', case
      when trim(coalesce(p.full_name, '')) = '' then 'WeShare Driver'
      else split_part(trim(p.full_name), ' ', 1)
    end,
    'full_name', coalesce(nullif(trim(p.full_name), ''), 'WeShare Driver'),
    'phone', coalesce(p.phone, ''),
    'license_plate', coalesce(dv.license_plate, ''),
    'car_model', coalesce(dv.car_model, 'Vehicle'),
    'car_color', coalesce(dv.car_color, 'Silver'),
    'driver_verified', dv.status = 'approved',
    'avg_rating', rs.avg_rating,
    'rating_count', coalesce(rs.rating_count, 0)
  )
  into result
  from public.profiles p
  inner join public.driver_verifications dv
    on dv.user_id = p.id and dv.status = 'approved'
  left join public.driver_rating_stats(array[p_driver_id]) rs on rs.driver_id = p.id
  where p.id = p_driver_id;

  return result;
end;
$$;

revoke all on function public.get_driver_booking_details(uuid) from public;
grant execute on function public.get_driver_booking_details(uuid) to authenticated;

drop function if exists public.search_rides(text, text, integer);
create function public.search_rides(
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
  driver_car_color text,
  driver_avg_rating numeric,
  driver_rating_count integer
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
  ),
  stats as (
    select
      rv.driver_id,
      case when count(*) >= 3 then round(avg(rv.rating)::numeric, 1) end as avg_rating,
      count(*)::integer as rating_count
    from public.ride_reviews rv
    where rv.hidden = false
    group by rv.driver_id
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
    dv.car_color,
    s.avg_rating,
    coalesce(s.rating_count, 0)
  from public.rides r
  cross join q
  left join public.driver_verifications dv
    on dv.user_id = r.posted_by and dv.status = 'approved'
  left join public.profiles p
    on p.id = dv.user_id
  left join stats s
    on s.driver_id = r.posted_by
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
