-- Run once in Supabase after supabase.sql: SQL Editor -> New query -> paste -> Run.
-- Step 2 of the backend: partner offers (listings), their documents and photos.

-- Who may moderate. Set a role by hand (see the end of this file).
create or replace function public.is_staff() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'moderator'));
$$;

create or replace function public.is_partner() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('partner', 'admin'));
$$;

create table if not exists public.listings (
  id         text primary key default ('p-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  owner      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status     text not null default 'draft' check (status in ('draft', 'review', 'live', 'paused', 'rejected', 'archive')),
  reason     text,                                -- why the moderator turned it down
  host       text,                                -- business name shown to travellers, copied from the profile
  approved   boolean not null default false,      -- a moderator has approved the current text
  data       jsonb not null,                      -- the offer itself (everything except documents)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists listings_owner_idx on public.listings (owner);
create index if not exists listings_status_idx on public.listings (status);

-- Documents are private: only the owner and staff can read them.
create table if not exists public.listing_docs (
  listing_id text primary key references public.listings(id) on delete cascade,
  docs       jsonb not null default '{}'
);

alter table public.listings enable row level security;
alter table public.listing_docs enable row level security;

-- Read: everyone sees live offers, a partner sees their own, staff see all.
drop policy if exists "listings read" on public.listings;
create policy "listings read" on public.listings for select
  using (status = 'live' or owner = auth.uid() or public.is_staff());

-- Create: only a partner, only for themselves, only as draft or review.
drop policy if exists "listings insert" on public.listings;
create policy "listings insert" on public.listings for insert to authenticated
  with check (owner = auth.uid() and public.is_partner() and status in ('draft', 'review'));

-- Change: the owner may pause, archive, send to review, or go live again only if a moderator already approved it.
drop policy if exists "listings update own" on public.listings;
create policy "listings update own" on public.listings for update to authenticated
  using (owner = auth.uid())
  with check (owner = auth.uid() and (status in ('draft', 'review', 'paused', 'archive') or (status = 'live' and approved)));

drop policy if exists "listings delete own" on public.listings;
create policy "listings delete own" on public.listings for delete to authenticated
  using (owner = auth.uid() or public.is_staff());

drop policy if exists "docs read" on public.listing_docs;
create policy "docs read" on public.listing_docs for select to authenticated
  using (public.is_staff() or exists (select 1 from public.listings l where l.id = listing_id and l.owner = auth.uid()));

drop policy if exists "docs write" on public.listing_docs;
create policy "docs write" on public.listing_docs for all to authenticated
  using (exists (select 1 from public.listings l where l.id = listing_id and l.owner = auth.uid()))
  with check (exists (select 1 from public.listings l where l.id = listing_id and l.owner = auth.uid()));

-- Only these columns can be written from the browser.
revoke all on public.listings from anon, authenticated;
revoke all on public.listing_docs from anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert (data, status) on public.listings to authenticated;
grant update (data, status) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant select, insert, update, delete on public.listing_docs to authenticated;

-- On every write: copy the business name from the profile, and send edited live offers back to review.
create or replace function public.listings_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    select coalesce(nullif(business, ''), name) into new.host from public.profiles where id = new.owner;
    new.approved := false;
    new.reason := null;
  elsif not public.is_staff() then
    -- A partner who changes the text needs a new approval.
    if new.data is distinct from old.data then
      new.approved := false;
      if new.status = 'live' then new.status := 'review'; end if;
    end if;
    if new.status = 'review' then new.reason := null; end if;
  end if;
  return new;
end $$;

drop trigger if exists listings_guard_trg on public.listings;
create trigger listings_guard_trg before insert or update on public.listings
  for each row execute function public.listings_guard();

-- Moderation: only staff. Approve, reject (with a reason), pause or archive any offer.
create or replace function public.moderate_listing(p_id text, p_status text, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_status not in ('live', 'rejected', 'paused', 'archive', 'review') then raise exception 'bad status'; end if;
  update public.listings
     set status = p_status,
         reason = case when p_status = 'rejected' then p_reason else null end,
         approved = case when p_status = 'live' then true when p_status = 'rejected' then false else approved end
   where id = p_id;
end $$;
revoke all on function public.moderate_listing(text, text, text) from public, anon;
grant execute on function public.moderate_listing(text, text, text) to authenticated;

-- Photos: a public bucket. Anyone can look, a signed-in partner can add and remove files in their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects for select using (bucket_id = 'listing-photos');

drop policy if exists "photos add" on storage.objects;
create policy "photos add" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "photos remove" on storage.objects;
create policy "photos remove" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- To make yourself the moderator (replace the email), run this once:
-- update public.profiles set role = 'admin' where email = 'you@example.com';
