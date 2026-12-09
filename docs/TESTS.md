# Test results

## Database checks (automatic)
Scripts in `tests/`. They need `.env.local` with the two Supabase variables. Run from the project root:

    node tests/social.mjs     # saved, cart, messages, reviews: 15 checks
    node tests/admin.mjs      # staff-only actions, prices, refunds, documents: 35 checks

Each prints `N passed, M failed` and exits with an error if anything failed. They create accounts named `dk.<something>@gmail.com`; remove them afterwards with `docs/cleanup-test-data.sql`.

What they prove: a user sees only their own saved offers, cart and messages; a booking cannot be reviewed before the trip is confirmed and over; staff-only actions (settings, verification, moderation, translations, refunds, offers for partners) are refused for ordinary users and guests; documents are private; the server computes seasonal prices, paid extras and refund shares.

## Done by hand or with a browser script
- 61 pages of the site open without a broken link (crawl of the Russian version).
- 10 key pages have no horizontal overflow at 390 px width.
- Booking with a server-checked price was tried on a live offer: the total sent by the browser (1) was replaced by the computed one (300).

## Not tested without an admin sign-in
Verify a partner, hide a review, add an offer for a partner, mark a refund after a paid booking is cancelled, open an uploaded document, write a translation, Excel export. They need an admin account in the browser.
