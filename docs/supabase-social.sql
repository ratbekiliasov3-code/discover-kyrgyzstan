-- Run once in Supabase after supabase-bookings.sql: SQL Editor -> New query -> paste -> Run.
-- Step 4 of the backend: reviews, messages between traveller and host, saved offers, cart.

/* ---------- reviews ---------- */
-- One review per booking. Only the traveller of a confirmed trip that is over may write it.
create table if not exists public.reviews (
  code       text primary key references public.bookings(code) on delete cascade,
  listing_id text not null,
  traveller  uuid not null references auth.users(id) on delete cascade,
  name       text,
  rating     int  not null check (rating between 1 and 5),
  text       text not null check (char_length(text) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists reviews_listing_idx on public.reviews (listing_id);
alter table public.reviews enable row level security;

drop policy if exists "reviews read" on public.reviews;
create policy "reviews read" on public.reviews for select using (true);
drop policy if exists "reviews insert" on public.reviews;
create policy "reviews insert" on public.reviews for insert to authenticated with check (traveller = auth.uid());

revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (code, rating, text) on public.reviews to authenticated;

create or replace function public.reviews_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare b public.bookings%rowtype; p public.profiles%rowtype;
begin
  select * into b from public.bookings where code = new.code;
  if not found or b.traveller is distinct from auth.uid() then raise exception 'not allowed'; end if;
  if b.status <> 'confirmed' or b.date >= current_date then raise exception 'trip is not over'; end if;
  select * into p from public.profiles where id = b.traveller;
  new.listing_id := b.listing_id;
  new.traveller := b.traveller;
  new.name := coalesce(nullif(p.name, ''), split_part(p.email, '@', 1));
  new.created_at := now();
  return new;
end $$;
drop trigger if exists reviews_before_insert_trg on public.reviews;
create trigger reviews_before_insert_trg before insert on public.reviews
  for each row execute function public.reviews_before_insert();

/* ---------- messages ---------- */
-- A thread is one traveller and one offer. The traveller, the host of the offer and staff can read it.
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  listing_id text not null,
  traveller  uuid not null references auth.users(id) on delete cascade,
  email      text not null,
  from_host  boolean not null default false,
  text       text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_thread_idx on public.messages (listing_id, traveller);
alter table public.messages enable row level security;

drop policy if exists "messages read" on public.messages;
create policy "messages read" on public.messages for select to authenticated
  using (traveller = auth.uid() or public.is_staff()
         or exists (select 1 from public.listings l where l.id = messages.listing_id and l.owner = auth.uid()));

revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;   -- writing goes only through the two functions below

create or replace function public.send_message(p_listing text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare p public.profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'sign in'; end if;
  select * into p from public.profiles where id = auth.uid();
  insert into public.messages (listing_id, traveller, email, text) values (p_listing, auth.uid(), p.email, left(trim(p_text), 2000));
end $$;
revoke all on function public.send_message(text, text) from public, anon;
grant execute on function public.send_message(text, text) to authenticated;

create or replace function public.reply_message(p_listing text, p_email text, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if not (public.is_staff() or coalesce(exists (select 1 from public.listings l where l.id = p_listing and l.owner = auth.uid()), false))
    then raise exception 'not allowed'; end if;
  select id into t from public.profiles where email = p_email;
  if t is null then raise exception 'no such traveller'; end if;
  insert into public.messages (listing_id, traveller, email, from_host, text) values (p_listing, t, p_email, true, left(trim(p_text), 2000));
end $$;
revoke all on function public.reply_message(text, text, text) from public, anon;
grant execute on function public.reply_message(text, text, text) to authenticated;

/* ---------- saved offers ---------- */
create table if not exists public.saved (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  listing_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
alter table public.saved enable row level security;
drop policy if exists "saved own" on public.saved;
create policy "saved own" on public.saved for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.saved from anon, authenticated;
grant select, delete on public.saved to authenticated;
grant insert (listing_id) on public.saved to authenticated;

/* ---------- cart ---------- */
create table if not exists public.cart_items (
  id         text primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  listing_id text not null,
  date       text not null,
  item       jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, listing_id, date)
);
alter table public.cart_items enable row level security;
drop policy if exists "cart own" on public.cart_items;
create policy "cart own" on public.cart_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.cart_items from anon, authenticated;
grant select, delete on public.cart_items to authenticated;
grant insert (id, listing_id, date, item) on public.cart_items to authenticated;
