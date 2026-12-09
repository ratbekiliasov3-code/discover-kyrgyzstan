-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Step 1 of the backend: accounts. Every sign-up gets a row in `profiles`.

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  name       text,
  role       text not null default 'traveller' check (role in ('traveller', 'partner', 'moderator', 'finance', 'admin')),
  business   text,
  phone      text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- A person sees and edits only their own row.
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles for select using (auth.uid() = id);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- ...and may change only these columns. `role` and `email` cannot be changed from the browser,
-- so nobody can make themselves an admin. Staff roles are set by hand here in SQL.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, business, phone) on public.profiles to authenticated;

-- On sign-up copy the form values into profiles. Only traveller or partner can be chosen at sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role, business, phone)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'name', ''),
    case when new.raw_user_meta_data ->> 'role' = 'partner' then 'partner' else 'traveller' end,
    nullif(new.raw_user_meta_data ->> 'business', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- To make someone an admin later (replace the email):
-- update public.profiles set role = 'admin' where email = 'you@example.com';
