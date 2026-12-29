-- Demo card payment. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- The traveller pays their own confirmed booking. NO real money moves and no card number is stored,
-- only the last 4 digits. Replace with a real payment provider before launch.
alter table public.bookings add column if not exists card_last4 text;

create or replace function public.pay_booking_demo(p_code text, p_last4 text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bookings set pay = 'paid', paid_at = now(), card_last4 = right(regexp_replace(coalesce(p_last4, ''), '\D', '', 'g'), 4)
   where code = p_code and traveller = auth.uid() and status = 'confirmed' and pay is distinct from 'paid';
  if not found then raise exception 'cannot pay'; end if;
end $$;
revoke all on function public.pay_booking_demo(text, text) from public, anon;
grant execute on function public.pay_booking_demo(text, text) to authenticated;
