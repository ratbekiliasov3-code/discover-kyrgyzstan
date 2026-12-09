-- Run once in Supabase after supabase-social.sql: SQL Editor -> New query -> paste -> Run.
-- Step 5: admin settings in the database, support requests, partner verification, review moderation,
-- admin adds an offer for a partner, server-side price check.

/* ---------- site settings: commission rates, categories, home texts ---------- */
create table if not exists public.site_settings (
  key        text primary key check (key in ('rates', 'cats', 'home')),
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "settings read" on public.site_settings;
create policy "settings read" on public.site_settings for select using (true);
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;

create or replace function public.set_setting(p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  insert into public.site_settings (key, value) values (p_key, p_value)
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
revoke all on function public.set_setting(text, jsonb) from public, anon;
grant execute on function public.set_setting(text, jsonb) to authenticated;

/* ---------- support requests (help page and the corner chat) ---------- */
create table if not exists public.support_requests (
  id         bigint generated always as identity primary key,
  topic      text,
  name       text check (char_length(name) <= 200),
  contact    text check (char_length(contact) <= 200),
  msg        text not null check (char_length(msg) between 1 and 4000),
  page       text,
  created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
drop policy if exists "support insert" on public.support_requests;
create policy "support insert" on public.support_requests for insert to anon, authenticated with check (true);
drop policy if exists "support read" on public.support_requests;
create policy "support read" on public.support_requests for select to authenticated using (public.is_staff());
revoke all on public.support_requests from anon, authenticated;
grant insert (topic, name, contact, msg, page) on public.support_requests to anon, authenticated;
grant select on public.support_requests to authenticated;

/* ---------- partner verification ---------- */
alter table public.profiles add column if not exists verified boolean not null default false;
alter table public.listings add column if not exists verified boolean not null default false;

-- staff may read every profile (the people list in /admin)
drop policy if exists "profiles read staff" on public.profiles;
create policy "profiles read staff" on public.profiles for select using (public.is_staff());

create or replace function public.set_verified(p_user uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.profiles set verified = p_on where id = p_user;
  update public.listings set verified = p_on where owner = p_user;
end $$;
revoke all on function public.set_verified(uuid, boolean) from public, anon;
grant execute on function public.set_verified(uuid, boolean) to authenticated;

-- a new offer takes the verification of its owner; the owner cannot change it (not in the column grants)
create or replace function public.listings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    select coalesce(nullif(business, ''), name), verified into new.host, new.verified from public.profiles where id = new.owner;
    new.approved := false;
    new.reason := null;
  elsif not public.is_staff() then
    new.verified := old.verified;
    if new.data is distinct from old.data then
      new.approved := false;
      if new.status = 'live' then new.status := 'review'; end if;
    end if;
    if new.status = 'review' then new.reason := null; end if;
  end if;
  return new;
end $$;

/* ---------- admin adds an offer for a partner, then hands it over ---------- */
create or replace function public.admin_create_listing(p_data jsonb, p_host text) returns text
language plpgsql security definer set search_path = public as $$
declare new_id text;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  insert into public.listings (owner, status, data) values (auth.uid(), 'review', p_data) returning id into new_id;
  update public.listings set status = 'live', approved = true, host = nullif(trim(p_host), '') where id = new_id;
  return new_id;
end $$;
revoke all on function public.admin_create_listing(jsonb, text) from public, anon;
grant execute on function public.admin_create_listing(jsonb, text) to authenticated;

create or replace function public.transfer_listing(p_id text, p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare p public.profiles%rowtype;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  select * into p from public.profiles where lower(email) = lower(trim(p_email)) and role = 'partner';
  if not found then raise exception 'no such partner'; end if;
  update public.listings set owner = p.id, host = coalesce(nullif(p.business, ''), p.name), verified = p.verified where id = p_id;
end $$;
revoke all on function public.transfer_listing(text, text) from public, anon;
grant execute on function public.transfer_listing(text, text) to authenticated;

/* ---------- review moderation ---------- */
alter table public.reviews add column if not exists hidden boolean not null default false;
drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select
  using (not hidden or traveller = auth.uid() or public.is_staff());

create or replace function public.set_review_hidden(p_code text, p_hidden boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.reviews set hidden = p_hidden where code = p_code;
end $$;
revoke all on function public.set_review_hidden(text, boolean) from public, anon;
grant execute on function public.set_review_hidden(text, boolean) to authenticated;

/* ---------- server-side price ---------- */
-- Price of one unit on a date: a seasonal price when the month has one ("6,7,8 = 30" lines, months 1-12).
create or replace function public.listing_unit_price(d jsonb, on_date date) returns numeric
language plpgsql immutable as $$
declare line text; parts text[]; m text; found_price numeric;
begin
  for line in select trim(x) from regexp_split_to_table(coalesce(d ->> 'seasonal', ''), E'\n') x loop
    parts := string_to_array(line, '=');
    continue when array_length(parts, 1) <> 2;
    for m in select trim(y) from regexp_split_to_table(trim(parts[1]), '[,\s]+') y loop
      if m ~ '^\d+$' and m::int = extract(month from on_date)::int and trim(parts[2]) ~ '^\d+(\.\d+)?$' and trim(parts[2])::numeric > 0 then
        return trim(parts[2])::numeric;
      end if;
    end loop;
  end loop;
  return (d ->> 'price')::numeric;
end $$;

-- Sum of the chosen paid extras ("Name = 15" lines): price per person, per chosen extra.
create or replace function public.listing_extras_price(d jsonb, opts text[]) returns numeric
language plpgsql immutable as $$
declare line text; parts text[]; s numeric := 0;
begin
  for line in select trim(x) from regexp_split_to_table(coalesce(d ->> 'extras', ''), E'\n') x loop
    parts := string_to_array(line, '=');
    continue when array_length(parts, 1) <> 2;
    if trim(parts[1]) = any (coalesce(opts, '{}')) and trim(parts[2]) ~ '^\d+(\.\d+)?$' then
      s := s + trim(parts[2])::numeric;
    end if;
  end loop;
  return s;
end $$;

create or replace function public.bookings_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  l public.listings%rowtype;
  p public.profiles%rowtype;
  price numeric; kidp numeric; g int; qty numeric; base numeric; unit text;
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

    -- The total is computed here, whatever the browser sent. Same rules as the booking box.
    unit := l.data ->> 'unit';
    price := public.listing_unit_price(l.data, new.date);
    g := greatest(1, new.travellers - coalesce(new.kids, 0));
    kidp := round(price * coalesce(nullif(l.data ->> 'kid', '')::numeric, 100) / 100);
    if unit = 'per_person' then qty := g; base := price * g + kidp * coalesce(new.kids, 0);
    elsif unit = 'per_night' then qty := new.days * ceil(g / 2.0); base := price * qty;
    elsif l.data ->> 'cat' = 'rent' then qty := new.days * g; base := price * qty;
    elsif unit = 'per_day' then qty := new.days; base := price * qty;
    elsif unit = 'per_hour' then qty := least(24, greatest(1, new.quantity)); base := price * qty;
    elsif unit = 'per_group' then qty := 1; base := price;
    else qty := ceil(g / 3.0); base := price * qty;
    end if;
    new.quantity := qty::int;
    new.total := base + public.listing_extras_price(l.data, new.opts) * new.travellers;
  else
    new.partner := null;      -- a sample offer of the platform: its prices live in the site code, the total stays as sent
  end if;
  return new;
end $$;
