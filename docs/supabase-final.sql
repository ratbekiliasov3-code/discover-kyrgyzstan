-- Run once in Supabase after supabase-admin.sql: SQL Editor -> New query -> paste -> Run.
-- Step 6: copy of conditions in a booking, refunds, action log, private partner documents, translations.

/* ---------- bookings: conditions copy and refunds ---------- */
alter table public.bookings add column if not exists snapshot jsonb;        -- what was promised when the booking was made
alter table public.bookings add column if not exists refund numeric;        -- money to give back after a paid booking is cancelled
alter table public.bookings add column if not exists refund_status text check (refund_status in ('due', 'done'));
alter table public.bookings add column if not exists cancelled_at timestamptz;

-- Share of the money returned, by the offer's cancellation rule and days left before the start.
create or replace function public.refund_percent(policy text, days_left int) returns int
language sql immutable as $$
  select case coalesce(policy, 'moderate')
    when 'flexible' then case when days_left >= 2 then 100 when days_left >= 1 then 50 else 0 end
    when 'strict'   then case when days_left >= 14 then 50 else 0 end
    else                 case when days_left >= 7 then 100 when days_left >= 3 then 50 else 0 end
  end
$$;

create or replace function public.cancel_booking(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bookings%rowtype; pct int; amount numeric;
begin
  select * into b from public.bookings where code = p_code and traveller = auth.uid() and status in ('sent', 'confirmed') for update;
  if not found then raise exception 'cannot cancel'; end if;
  amount := null;
  if b.pay = 'paid' then
    pct := public.refund_percent(b.snapshot ->> 'cancel', b.date - current_date);
    amount := round(b.total * pct / 100.0);
  end if;
  update public.bookings
     set status = 'cancelled', cancelled_at = now(), refund = amount,
         refund_status = case when coalesce(amount, 0) > 0 then 'due' else null end
   where code = p_code;
end $$;
revoke all on function public.cancel_booking(text) from public, anon;
grant execute on function public.cancel_booking(text) to authenticated;

create or replace function public.mark_refunded(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.bookings set refund_status = 'done' where code = p_code and refund_status = 'due';
end $$;
revoke all on function public.mark_refunded(text) from public, anon;
grant execute on function public.mark_refunded(text) to authenticated;

-- The same trigger as before, now also saving a copy of the conditions.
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
  new.refund := null; new.refund_status := null; new.cancelled_at := null;
  if new.date < current_date then raise exception 'date in the past'; end if;
  select * into l from public.listings where id = new.listing_id;
  if found then
    if l.status <> 'live' then raise exception 'offer is not published'; end if;
    new.partner := l.owner;
    new.spots := nullif(l.data ->> 'spots', '')::int;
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
    new.snapshot := jsonb_build_object(
      'titleEn', l.data ->> 'titleEn', 'titleRu', l.data ->> 'titleRu', 'place', l.data ->> 'place',
      'unit', unit, 'unitPrice', price, 'cancel', coalesce(l.data ->> 'cancel', 'moderate'),
      'includes', l.data ->> 'includes', 'excludes', l.data ->> 'excludes', 'host', l.host);
  else
    new.partner := null;
    new.snapshot := jsonb_build_object('cancel', 'moderate');
  end if;
  return new;
end $$;

/* ---------- action log ---------- */
create table if not exists public.audit_log (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  actor  uuid,
  who    text,
  action text not null,
  target text,
  detail text
);
create index if not exists audit_log_at_idx on public.audit_log (at desc);
alter table public.audit_log enable row level security;
drop policy if exists "audit read" on public.audit_log;
create policy "audit read" on public.audit_log for select to authenticated using (public.is_staff());
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create or replace function public.audit_write() returns trigger
language plpgsql security definer set search_path = public as $$
declare who text; act text; tgt text; det text;
begin
  select email into who from public.profiles where id = auth.uid();
  if tg_table_name = 'listings' then
    tgt := coalesce(new.id, old.id);
    if tg_op = 'INSERT' then act := 'offer created'; det := new.status;
    elsif tg_op = 'DELETE' then act := 'offer deleted';
    else
      if new.status is not distinct from old.status and new.owner is not distinct from old.owner and new.verified is not distinct from old.verified then return new; end if;
      act := 'offer changed'; det := old.status || ' -> ' || new.status || case when new.owner <> old.owner then ' (owner changed)' else '' end;
    end if;
  elsif tg_table_name = 'bookings' then
    tgt := new.code;
    if new.status is not distinct from old.status and new.pay is not distinct from old.pay and new.refund_status is not distinct from old.refund_status then return new; end if;
    act := 'booking changed'; det := old.status || '/' || coalesce(old.pay, '-') || ' -> ' || new.status || '/' || coalesce(new.pay, '-') || coalesce(' refund ' || new.refund_status, '');
  elsif tg_table_name = 'profiles' then
    tgt := new.email;
    if new.verified is not distinct from old.verified and new.role is not distinct from old.role then return new; end if;
    act := 'profile changed'; det := 'verified ' || old.verified || ' -> ' || new.verified || ', role ' || old.role || ' -> ' || new.role;
  elsif tg_table_name = 'reviews' then
    tgt := new.code;
    if new.hidden is not distinct from old.hidden then return new; end if;
    act := case when new.hidden then 'review hidden' else 'review shown' end;
  elsif tg_table_name = 'site_settings' then
    tgt := new.key; act := 'setting saved';
  end if;
  insert into public.audit_log (actor, who, action, target, detail) values (auth.uid(), who, act, tgt, det);
  return coalesce(new, old);
end $$;

drop trigger if exists audit_listings on public.listings;
create trigger audit_listings after insert or update or delete on public.listings for each row execute function public.audit_write();
drop trigger if exists audit_bookings on public.bookings;
create trigger audit_bookings after update on public.bookings for each row execute function public.audit_write();
drop trigger if exists audit_profiles on public.profiles;
create trigger audit_profiles after update on public.profiles for each row execute function public.audit_write();
drop trigger if exists audit_reviews on public.reviews;
create trigger audit_reviews after update on public.reviews for each row execute function public.audit_write();
drop trigger if exists audit_settings on public.site_settings;
create trigger audit_settings after insert or update on public.site_settings for each row execute function public.audit_write();

/* ---------- partner documents: a private bucket ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-docs', 'partner-docs', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

drop policy if exists "docs own add" on storage.objects;
create policy "docs own add" on storage.objects for insert to authenticated
  with check (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "docs own read" on storage.objects;
create policy "docs own read" on storage.objects for select to authenticated
  using (bucket_id = 'partner-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
drop policy if exists "docs own remove" on storage.objects;
create policy "docs own remove" on storage.objects for delete to authenticated
  using (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = auth.uid()::text);

/* ---------- translations of an offer, written by the admin ---------- */
create or replace function public.set_translation(p_id text, p_lang text, p_title text, p_desc text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_lang not in ('ky', 'ar', 'zh') then raise exception 'bad language'; end if;
  update public.listings
     set data = jsonb_set(data, '{tr}', coalesce(data -> 'tr', '{}'::jsonb) || jsonb_build_object(p_lang, jsonb_build_object('title', p_title, 'desc', p_desc)))
   where id = p_id;
end $$;
revoke all on function public.set_translation(text, text, text, text) from public, anon;
grant execute on function public.set_translation(text, text, text, text) to authenticated;
