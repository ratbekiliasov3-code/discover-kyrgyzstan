# What the real backend needs

For the two founders and whoever builds the server. The site is a frontend prototype: everything is stored in the browser (`localStorage`) and `src/lib/api.ts` pretends to be a server. The list of calls the UI already makes is in `docs/API.md`. This file says what stands behind them and how big it is.

The estimates are rough, for one developer who knows the stack, and exclude design and photos.

## 1. Decisions to make first

| Question | Options | Suggestion |
|---|---|---|
| Server stack | Node (Next.js route handlers) + Postgres, or a ready service (Supabase, Firebase) | Postgres with Supabase: auth, database, file storage and roles in one place, least code to write |
| Where it runs | Netlify (frontend) + Supabase (backend), or one VPS | keep Netlify for the frontend |
| Payments in Kyrgyzstan | Local acquirers (Optima, Demir, Elcart), Stripe is not available for local companies | ask a bank early: contract and approval take weeks, longer than the code |
| Who holds the money | Platform collects, pays partners after the trip (the UI assumes this) | needs a legal entity and a merchant account |
| Email / SMS | Resend or Postmark for email, a local SMS gateway | email first, SMS later |

## 2. Parts of the backend

1. **Accounts.** Register, sign in, password reset, email check. Roles: traveller, partner, moderator, finance, admin. Sessions in cookies. (3–5 days)
2. **Listings.** Create and edit by partners, photos and documents upload (private storage for documents), statuses draft, review, live, paused, rejected, archive. Public catalogue with filters from `docs/API.md` (date, people, language, format, rating, price). (5–8 days)
3. **Availability and bookings.** Places per day, closed dates, price rules (season, children, per hour, per group, options). The server must recompute the price and check places itself, the browser cannot be trusted. A confirmed booking holds places; two confirmations at once must not overbook (a database transaction or a row lock). (5–8 days)
4. **Orders and cart.** One order with several bookings, each host confirms their own part, order status computed from its parts. (2–3 days)
5. **Payments.** Pay after confirmation, a webhook from the acquirer, statuses awaiting and paid, refunds by the cancellation rule (free up to 7 days before). Commission stored on each booking at creation. Partner payout three days after the trip. (5–10 days, plus the bank's approval time)
6. **Reviews.** Only for a completed booking, one per booking. (1–2 days)
7. **Messages and notifications.** Traveller to host messages, email on confirm, decline, payment and rejection (the prototype already has the texts), notifications list. (3–4 days)
8. **Admin.** Moderation queue with checklist and rejection reason, commission by category and by partner, categories without code, home page texts, users, support messages, payment list, CSV export, event counts. Every action goes to an audit log (who, what, when). Roles decide who sees which section (moderator only moderation, finance only payments and commission). (4–6 days)
9. **Analytics.** Real GA4 measurement ID in place of the local counters. (0.5 day)
10. **Planner and helper with AI.** Server route with the Claude key kept on the server, rate limits per IP, no personal data in prompts. Already built as `/api/ai`; it needs the key and limits. (1–2 days)
11. **Languages.** Listing and place texts for en, ru, ky, ar, zh stored in the database (now they sit in source files). Editor in admin so partners and staff can add translations. (3–4 days)
12. **Safety.** Rate limits, input validation on every call, file type and size checks, CSRF, backups, error tracking, privacy policy and terms checked by a lawyer, deletion of personal data on request. (3–5 days)

## 3. Data (main tables)

`users`, `partners` (profile, verification badges, commission override), `listings`, `listing_texts` (per language), `listing_photos`, `listing_docs`, `price_rules`, `availability` (listing, date, places, open), `orders`, `bookings`, `payments`, `payouts`, `reviews`, `messages`, `notifications`, `categories` (custom ones included), `commission_rates`, `home_texts`, `support_messages`, `audit_log`, `events`.

## 4. Order of work

1. Accounts, listings, photo storage, catalogue (partners can really publish, travellers can really see).
2. Availability, bookings, price check on the server, confirmation by the host.
3. Admin with login and roles and the audit log (replaces the open `/admin` page).
4. Payments and payouts (start the bank paperwork in step 1).
5. Email, notifications, reviews, messages.
6. Languages in the database, AI on the server, GA4, backups.

## 5. Total

About 35–55 working days for one developer, so roughly 2 to 3 months for a single person, or 5 to 7 weeks for two. The bank's approval for online payments runs in parallel and is the most likely thing to delay launch.

## 6. What stays in the frontend

Almost all of it. The UI calls `src/lib/api.ts`; replacing its bodies with real `fetch` calls to the endpoints in `docs/API.md` (plus the new ones: orders, payments, admin, notifications) keeps pages and design unchanged. The `localStorage` keys listed in `src/lib/storage.ts` become database tables.

## 7. What is not covered

Mobile apps, partner contracts and payouts accounting by an accountant, customer support staffing, and tax rules for the platform's commission. Each needs its own owner.
