# Discover Kyrgyzstan: handoff notes

## Stack
Next.js 16 (App Router), React 19, TypeScript, plain CSS. Backend: Supabase (Auth, Postgres with row level security, Storage). Hosting: Netlify, auto deploy from GitHub `main`.
Without the two env variables the site runs in demo mode on browser storage.

## Environment variables
| Name | What |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable key (safe in the browser). Never put the `service_role` key anywhere in this repo |
| `NEXT_PUBLIC_SITE_URL` | public address, used by sitemap and robots |
| `NEXT_PUBLIC_WHATSAPP` | number for the WhatsApp button; the button is hidden without it |
| `NEXT_PUBLIC_GA_ID` | Google Analytics 4 measurement id |

## Database
Run these in the Supabase SQL Editor, in this order, once: `docs/supabase.sql`, `supabase-listings.sql`, `supabase-bookings.sql`, `supabase-social.sql`, `supabase-admin.sql`, `supabase-final.sql`. All are safe to run again.

Tables: `profiles` (roles: traveller, partner, moderator, admin), `listings` (+ `listing_docs`, private), `bookings` (+ `blocked_dates`), `reviews`, `messages`, `saved`, `cart_items`, `site_settings` (rates, categories, home texts), `support_requests`, `audit_log`.
Storage: `listing-photos` (public), `partner-docs` (private, owner and staff).

Every table has row level security. Writes that need checks go through functions (RPC), all with `security definer`:
`moderate_listing`, `answer_booking`, `cancel_booking`, `mark_paid`, `mark_refunded`, `set_blocked`, `send_message`, `reply_message`, `set_verified`, `set_review_hidden`, `set_setting`, `set_translation`, `admin_create_listing`, `transfer_listing`.
The total of a booking is computed by the database (trigger `bookings_before_insert`) from the offer's data. Offers that exist only in the site code (the sample offers) keep the total sent by the browser.

Make someone an admin: `update public.profiles set role = 'admin' where email = '...';`

## API for a mobile app
The same Supabase project serves a mobile app: use the Supabase client libraries with the same URL and publishable key. The functions above are called with `rpc`, tables with `from(...)`. Nothing else is needed on the server.

## Backups
The free Supabase plan has no automatic backups. Before launch either move to the Pro plan (daily backups) or run a dump regularly:
`pg_dump "postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres" --no-owner -Fc -f backup.dump`
Restore into a new project with `pg_restore --no-owner -d <connection string> backup.dump`. Files in Storage are not part of the dump: download them separately.

## Test and production
Use two Supabase projects (for example `discover-kyrgyzstan-test` and `discover-kyrgyzstan`) and two Netlify sites or a branch deploy, each with its own env variables. Run the six SQL files in each project.

## Not done yet
Real e-mails (booking notices, confirm e-mail) wait for a domain and a mail service. Online payment: an admin marks payments by hand. Sample offers and their ratings are placeholders to be removed before launch.
