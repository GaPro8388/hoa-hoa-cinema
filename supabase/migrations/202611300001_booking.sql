-- Dedicated Group 7 Supabase project only. No real payment integration.
begin;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.admins (user_id uuid primary key references auth.users(id) on delete cascade);
create table private.settings (id boolean primary key default true check (id), demo_checkout boolean not null default false);
insert into private.settings values (true, false);

create table public.movies (
  id uuid primary key default gen_random_uuid(), title text not null check (length(trim(title)) between 1 and 100),
  duration_minutes integer not null check (duration_minutes between 1 and 400),
  age_rating text not null check (age_rating in ('P','T13','T16','T18')), active boolean not null default true
);
create table public.rooms (id uuid primary key default gen_random_uuid(), name text not null check (length(trim(name)) between 1 and 100));
create table public.seats (
  id uuid primary key default gen_random_uuid(), room_id uuid not null references public.rooms(id),
  label text not null, surcharge integer not null default 0 check (surcharge between 0 and 1000000), unique(room_id,label)
);
create table public.showtimes (
  id uuid primary key default gen_random_uuid(), movie_id uuid not null references public.movies(id),
  room_id uuid not null references public.rooms(id), starts_at timestamptz not null,
  base_price integer not null check (base_price between 1000 and 1000000), active boolean not null default true
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id),
  showtime_id uuid not null references public.showtimes(id), request_id uuid not null,
  status text not null default 'held' check (status in ('held','confirmed','cancelled','expired')),
  total integer not null check (total > 0), expires_at timestamptz not null,
  created_at timestamptz not null default clock_timestamp(), confirmed_at timestamptz,
  payment_mode text check (payment_mode = 'simulated'), unique(user_id,request_id), unique(id,showtime_id)
);
create table public.booking_seats (
  booking_id uuid not null, showtime_id uuid not null, seat_id uuid not null references public.seats(id),
  unit_price integer not null check (unit_price > 0), primary key(booking_id,seat_id),
  foreign key (booking_id,showtime_id) references public.bookings(id,showtime_id)
);
-- Only active occupancy lives here. History remains in booking_seats.
create table public.seat_claims (
  showtime_id uuid not null, seat_id uuid not null references public.seats(id), booking_id uuid not null,
  primary key(showtime_id,seat_id),
  foreign key(booking_id,showtime_id) references public.bookings(id,showtime_id)
);
create index bookings_showtime on public.bookings(showtime_id);
create index bookings_user on public.bookings(user_id);
create index booking_seats_seat on public.booking_seats(seat_id);
create index claims_booking on public.seat_claims(booking_id);
create index showtimes_movie on public.showtimes(movie_id);
create index showtimes_room on public.showtimes(room_id);

create function public.is_cinema_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_cinema_admin() from public, anon;
grant execute on function public.is_cinema_admin() to authenticated;

alter table public.movies enable row level security;
alter table public.rooms enable row level security;
alter table public.seats enable row level security;
alter table public.showtimes enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_seats enable row level security;
alter table public.seat_claims enable row level security;
revoke all on public.movies, public.rooms, public.seats, public.showtimes, public.bookings, public.booking_seats, public.seat_claims from anon, authenticated;
grant select on public.movies, public.rooms, public.seats, public.showtimes to anon, authenticated;
grant insert, update, delete on public.movies, public.rooms, public.seats, public.showtimes to authenticated;
grant select on public.bookings, public.booking_seats to authenticated;
create policy movies_read on public.movies for select to anon, authenticated using(true);
create policy rooms_read on public.rooms for select to anon, authenticated using(true);
create policy seats_read on public.seats for select to anon, authenticated using(true);
create policy shows_read on public.showtimes for select to anon, authenticated using(true);
create policy movies_admin on public.movies for all to authenticated using(public.is_cinema_admin()) with check(public.is_cinema_admin());
create policy rooms_admin on public.rooms for all to authenticated using(public.is_cinema_admin()) with check(public.is_cinema_admin());
create policy seats_admin on public.seats for all to authenticated using(public.is_cinema_admin()) with check(public.is_cinema_admin());
create policy shows_admin on public.showtimes for all to authenticated using(public.is_cinema_admin()) with check(public.is_cinema_admin());
create policy own_booking on public.bookings for select to authenticated using(user_id = (select auth.uid()));
create policy own_booking_seats on public.booking_seats for select to authenticated using(exists(select 1 from public.bookings b where b.id = booking_id and b.user_id = (select auth.uid())));

create function public.hold_seats(p_showtime uuid, p_seats uuid[], p_request uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_show public.showtimes; v_id uuid; v_total integer; v_count integer; v_now timestamptz;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if p_request is null or p_seats is null or cardinality(p_seats) not between 1 and 8
    or exists(select 1 from unnest(p_seats) s where s is null)
    or (select count(distinct s) from unnest(p_seats) s) <> cardinality(p_seats) then raise exception 'invalid_seats'; end if;
  -- Serialize idempotency keys even when concurrent requests target different shows.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text || p_request::text, 0));
  select id into v_id from public.bookings where user_id = v_user and request_id = p_request;
  if found then
    if not exists(select 1 from public.bookings b where b.id=v_id and b.showtime_id=p_showtime)
      or (select array_agg(seat_id order by seat_id) from public.booking_seats where booking_id=v_id) <> (select array_agg(s order by s) from unnest(p_seats) s)
      then raise exception 'idempotency_mismatch'; end if;
    return v_id;
  end if;
  select * into v_show from public.showtimes where id = p_showtime for update;
  v_now := clock_timestamp();
  if not found or not v_show.active or v_show.starts_at <= v_now then raise exception 'show_unavailable'; end if;
  if not exists(select 1 from public.movies where id=v_show.movie_id and active) then raise exception 'movie_unavailable'; end if;
  update public.bookings set status='expired' where showtime_id=p_showtime and status='held' and expires_at <= v_now;
  delete from public.seat_claims c using public.bookings b where c.booking_id=b.id and b.showtime_id=p_showtime and b.status in ('expired','cancelled');
  select count(*), sum(v_show.base_price + surcharge) into v_count,v_total from public.seats where id=any(p_seats) and room_id=v_show.room_id;
  if v_count <> cardinality(p_seats) then raise exception 'invalid_room_seats'; end if;
  if exists(select 1 from public.seat_claims where showtime_id=p_showtime and seat_id=any(p_seats)) then raise exception 'seat_unavailable'; end if;
  insert into public.bookings(user_id,showtime_id,request_id,total,expires_at) values(v_user,p_showtime,p_request,v_total,v_now + interval '5 minutes') returning id into v_id;
  insert into public.booking_seats select v_id,p_showtime,id,v_show.base_price+surcharge from public.seats where id=any(p_seats);
  insert into public.seat_claims select p_showtime,s,v_id from unnest(p_seats) s;
  return v_id;
end;
$$;

create function public.confirm_demo_booking(p_booking uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_booking public.bookings; v_show public.showtimes;
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if not (select demo_checkout from private.settings where id) then raise exception 'demo_checkout_disabled'; end if;
  select * into v_booking from public.bookings where id=p_booking and user_id=auth.uid();
  if not found then raise exception 'booking_not_found'; end if;
  select * into v_show from public.showtimes where id=v_booking.showtime_id for update;
  select * into v_booking from public.bookings where id=p_booking for update;
  if v_booking.status='confirmed' then return p_booking; end if;
  if v_booking.status <> 'held' or v_booking.expires_at <= clock_timestamp() then raise exception 'hold_expired'; end if;
  if not v_show.active or v_show.starts_at <= clock_timestamp() then raise exception 'show_unavailable'; end if;
  update public.bookings set status='confirmed',confirmed_at=clock_timestamp(),payment_mode='simulated' where id=p_booking;
  return p_booking;
end;
$$;
create function public.cancel_hold(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_booking public.bookings;
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  select * into v_booking from public.bookings where id=p_booking and user_id=auth.uid();
  if not found then raise exception 'booking_not_found'; end if;
  perform 1 from public.showtimes where id=v_booking.showtime_id for update;
  select * into v_booking from public.bookings where id=p_booking for update;
  if v_booking.status <> 'held' then raise exception 'not_held'; end if;
  update public.bookings set status='cancelled' where id=p_booking;
  delete from public.seat_claims where booking_id=p_booking;
end;
$$;
create function public.occupied_seats(p_showtime uuid) returns table(seat_id uuid)
language sql stable security definer set search_path = '' as $$
  select c.seat_id from public.seat_claims c join public.bookings b on b.id=c.booking_id
  where c.showtime_id=p_showtime and (b.status='confirmed' or (b.status='held' and b.expires_at > now()));
$$;
revoke all on function public.hold_seats(uuid,uuid[],uuid), public.confirm_demo_booking(uuid), public.cancel_hold(uuid), public.occupied_seats(uuid) from public,anon,authenticated;
grant execute on function public.hold_seats(uuid,uuid[],uuid), public.confirm_demo_booking(uuid), public.cancel_hold(uuid) to authenticated;
grant execute on function public.occupied_seats(uuid) to anon,authenticated;
commit;
