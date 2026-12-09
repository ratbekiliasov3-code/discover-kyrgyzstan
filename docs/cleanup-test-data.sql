-- Removes the test accounts made by the test scripts (emails like dk.something@gmail.com) with everything they own:
-- profiles, bookings, reviews, messages, saved, cart. Run the first query alone and look at the list, then run the delete.

-- 1) Who would be deleted:
select id, email, created_at from auth.users where email like 'dk.%@gmail.com' order by created_at;

-- 2) Delete them (rows in other tables follow through "on delete cascade"). Your own account is not matched by this pattern.
-- delete from auth.users where email like 'dk.%@gmail.com';
