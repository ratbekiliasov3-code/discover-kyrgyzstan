-- Run once in Supabase after supabase-listings.sql: SQL Editor -> New query -> paste -> Run.
-- Step 3 of the backend: bookings, closed days, places check at confirmation.

create table if not exists public.bookings (
  code        text primary key default ('DK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  traveller   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  partner     uuid references auth.users(id) on delete set null,  -- host of the offer; null for the platform's own sample offers
  listing_id  text not null,
  date        date not null,
  days        int not null default 1 check (days between 1 and 60),
  travellers  int not null check (travellers between 1 and 100),
  quantity    int not null default 1 check (quantity >= 1),
  kids        int,
  opts        text[],
  total       numeric not null check (total >= 0),
  rate        numeric check (rate is null or (rate >= 0 and rate <= 0.5)),   -- commission rate at the time of booking
  spots       int,                                                           -- places the offer has per day; null = no limit
  status      text not null default 'sent' check (status in ('sent', 'confirmed', 'declined', 'cancelled')),
  pay         text check (pay in ('awaiting', 'paid')),
  order_id    text,
  trip        jsonb,
  grp         text,
  name        text,
  email       text,
  created_at  timestamptz not null default now(),
  answered_at timestamptz,
  paid_at     timestamptz
);
create index if not exists bookings_traveller_idx on public.bookings (traveller);
create index if not exists bookings_partner_idx on public.bookings (partner);
create index if not exists bookings_listing_idx on public.bookings (listing_id, status);

create table if not exists public.blocked_dates (
  listing_id text not null,
  day        date not null,
  primary key (listing_id, day)
);

alter table public.bookings enable row level security;
alter table public.blocked_dates enable row level security;

-- A traveller sees their own bookings, a partner the requests for their offers, staff everything.
drop policy if exists "bookings read" on public.bookings;
create policy "bookings read" on public.bookings for select to authenticated
  using (traveller = auth.uid() or partner = auth.uid() or public.is_staff());

drop policy if exists "bookings insert" on public.bookings;
create policy "bookings insert" on public.bookings for insert to authenticated
  with check (traveller = auth.uid());

-- Closed days are public (the calendar needs them); only the owner or staff change them, through set_blocked().
drop policy if exists "blocked read" on public.blocked_dates;
create policy "blocked read" on public.blocked_dates for select using (true);

revoke all on public.bookings from anon, authenticated;
revoke all on public.blocked_dates from anon, authenticated;
grant select on public.bookings to authenticated;
grant insert (listing_id, date, days, travellers, quantity, kids, opts, total, rate, spots, order_id, trip, grp) on public.bookings to authenticated;
grant select on public.blocked_dates to anon, authenticated;

-- On creation: who booked, who hosts, what the offer allows. Whatever the browser sent for these is replaced.
create or replace function public.bookings_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  l public.listings%rowtype;
  p public.profiles%rowtype;
begin
  select * into p from public.profiles where id = new.traveller;
  new.name := coalesce(nullif(p.name, ''), split_part(p.email, '@', 1));
  new.email := p.email;
  new.status := 'sent';
  new.pay := null;
  new.answered_at := null;
  new.paid_at := null;
  if new.date < current_date then raise exception 'date in the past'; end if;
  select * into l from public.listings where id = new.listing_id;
  if found then
    if l.status <> 'live' then raise exception 'offer is not published'; end if;
    new.partner := l.owner;
    new.spots := nullif(l.data ->> 'spots', '')::int;
  else
    new.partner := null;      -- a sample offer of the platform
  end if;
  return new;
end $$;

drop trigger if exists bookings_before_insert_trg on public.bookings;
create trigger bookings_before_insert_trg before insert on public.bookings
  for each row execute function public.bookings_before_insert();

-- Confirmed bookings hold places. Anyone may see how many places are taken on which days, never who took them.
create or replace function public.listing_busy() returns table (listing_id text, date date, days int, travellers int)
language sql security definer stable set search_path = public as $$
  select listing_id, date, days, travellers from public.bookings where status = 'confirmed' and date + days >= current_date;
$$;
revoke all on function public.listing_busy() from public;
grant execute on function public.listing_busy() to anon, authenticated;

-- The host (or staff, for sample offers) confirms or declines. Confirming checks closed days and places again.
create or replace function public.answer_booking(p_code text, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare
  b public.bookings%rowtype;
  worst int;
begin
  if p_status not in ('confirmed', 'declined') then raise exception 'bad status'; end if;
  select * into b from public.bookings where code = p_code for update;
  if not found then raise exception 'no such booking'; end if;
  -- b.partner is null for sample offers: compare with coalesce, or the check would never fire
  if not (coalesce(b.partner = auth.uid(), false) or public.is_staff()) then raise exception 'not allowed'; end if;
  if b.status <> 'sent' then raise exception 'already answered'; end if;
  if p_status = 'confirmed' then
    perform pg_advisory_xact_lock(hashtext(b.listing_id));
    if exists (select 1 from public.blocked_dates d where d.listing_id = b.listing_id and d.day >= b.date and d.day < b.date + b.days) then
      raise exception 'closed';
    end if;
    if b.spots is not null then
      select coalesce(max(used), 0) into worst from (
        select (select coalesce(sum(o.travellers), 0) from public.bookings o
                 where o.listing_id = b.listing_id and o.status = 'confirmed' and o.code <> b.code
                   and g::date >= o.date and g::date < o.date + o.days) as used
          from generate_series(b.date, b.date + b.days - 1, interval '1 day') g
      ) s;
      if worst + b.travellers > b.spots then raise exception 'full'; end if;
    end if;
    update public.bookings set status = 'confirmed', pay = 'awaiting', answered_at = now() where code = p_code;
  else
    update public.bookings set status = 'declined', answered_at = now() where code = p_code;
  end if;
end $$;
revoke all on function public.answer_booking(text, text) from public, anon;
grant execute on function public.answer_booking(text, text) to authenticated;

-- The traveller cancels their own booking.
create or replace function public.cancel_booking(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set status = 'cancelled'
   where code = p_code and traveller = auth.uid() and status in ('sent', 'confirmed');
  if not found then raise exception 'cannot cancel'; end if;
end $$;
revoke all on function public.cancel_booking(text) from public, anon;
grant execute on function public.cancel_booking(text) to authenticated;

-- Until online payment exists, staff mark a booking as paid by hand.
create or replace function public.mark_paid(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.bookings set pay = 'paid', paid_at = now() where code = p_code and status = 'confirmed' and pay is distinct from 'paid';
end $$;
revoke all on function public.mark_paid(text) from public, anon;
grant execute on function public.mark_paid(text) to authenticated;

-- Closed days of one offer, replaced as a whole. Only its host or staff.
create or replace function public.set_blocked(p_listing text, p_days date[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_staff() or exists (select 1 from public.listings where id = p_listing and owner = auth.uid())) then
    raise exception 'not allowed';
  end if;
  delete from public.blocked_dates where listing_id = p_listing;
  insert into public.blocked_dates (listing_id, day) select p_listing, unnest(p_days) on conflict do nothing;
end $$;
revoke all on function public.set_blocked(text, date[]) from public, anon;
grant execute on function public.set_blocked(text, date[]) to authenticated;
