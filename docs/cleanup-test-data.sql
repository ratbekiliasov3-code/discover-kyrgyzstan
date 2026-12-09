-- Removes the test accounts made by the test scripts (emails like dk.something@gmail.com) with everything they own:
-- profiles, bookings, reviews, messages, saved, cart. Run query 1 and 2 first and look at the lists, then run the delete.

-- 1) Who would be deleted (admins and moderators are never deleted):
select u.id, u.email, p.role, u.created_at
from auth.users u left join public.profiles p on p.id = u.id
where u.email like 'dk.%@gmail.com' and coalesce(p.role, '') not in ('admin', 'moderator')
order by u.created_at;

-- 2) Who stays (should include your own admin account):
select u.email, p.role, u.created_at
from auth.users u left join public.profiles p on p.id = u.id
where u.email not like 'dk.%@gmail.com' or coalesce(p.role, '') in ('admin', 'moderator')
order by u.created_at;

-- 3) Delete (rows in other tables follow through "on delete cascade"):
-- delete from auth.users u
-- where u.email like 'dk.%@gmail.com'
--   and not exists (select 1 from public.profiles p where p.id = u.id and p.role in ('admin', 'moderator'));
