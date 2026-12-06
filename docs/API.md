# API expected by the frontend

Base URL: `NEXT_PUBLIC_API_URL`. JSON, cookies for the session (`credentials: "include"`).
Types refer to `src/lib/types.ts`. Prices are USD integers.

| Method | Path | Body | Returns | Used in |
|---|---|---|---|---|
| GET | `/listings?cat=&region=&maxPrice=&minRating=&verified=&q=&sort=` | — | `Listing[]` | catalog, home |
| GET | `/listings/:id` | — | `Listing` | offer page |
| POST | `/auth/login` | `{email, password}` | `User` | sign in |
| POST | `/auth/register` | `{name, email, password, role, business?, phone?}` | `User` | sign up |
| POST | `/auth/logout` | — | `204` | header |
| GET | `/me` | — | `User` | session restore |
| POST | `/bookings` | `{listingId, date, travellers, quantity, total}` | `{code}` | booking box |
| POST | `/planner` | `{days, travellers, budget, interests[]}` | `{days: PlanDay[], total}` | trip planner (AI) |
| GET | `/partner/listings` | — | `PartnerListing[]` | dashboard |
| POST | `/partner/listings` | multipart: fields of `ListingDraft` + `photos[]` + `docs[id|registration|licence|insurance]` + `status` | `PartnerListing` | add-offer form |
| GET | `/partner/stats?month=` | — | KPIs, monthly bookings | dashboard |
| GET | `/partner/bookings` | — | bookings list | dashboard |
| PUT | `/partner/availability/:listingId` | `{date, open, seats}` | `204` | dashboard calendar |

Rules the UI already assumes:
- Reviews can only be created for a completed booking (`verified booking`).
- Commission is charged to the partner, not the traveller (booking fee shown as $0).
- Verification badges: `id`, `biz`, `docs`; an offer with 2+ is shown as "Verified".
- Offer statuses: `draft` → `review` → `live`.
