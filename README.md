# Discover Kyrgyzstan — frontend

Travel marketplace for Kyrgyzstan: tours, stays, guides, transfers and experiences from verified local hosts.
Next.js 16 (App Router) + React 19 + TypeScript. Plain CSS, no UI library.

## Run

```bash
npm install
npm run dev          # http://localhost:3000 → redirects to /en
npm run build && npm start
npm run build:static # plain static site in ./out (any static hosting)
npm run typecheck
```

## Languages

Routes are prefixed: `/en/...`, `/ru/...`. Interface text lives in `src/i18n/en.ts` and `src/i18n/ru.ts`
(the Russian file is type-checked against the English one, so a missing key fails the build).
Listing content (title, description, inclusions, itinerary) is stored per language in `src/lib/data.ts`.
To add Kyrgyz: create `src/i18n/ky.ts`, add `"ky"` to `LOCALES` and to the `Locale` type, add `ky` texts to listings.

## Pages

| Route | What |
|---|---|
| `/[locale]` | Home: hero, search, destinations, top verified hosts, trust, planner teaser, partner CTA |
| `/[locale]/explore` | Catalog with filters (category, region, price, rating, verified), search, sort. Reads `?cat=` and `?region=` |
| `/[locale]/listing/[id]` | Offer page, gallery, badges, itinerary, host, reviews, booking box |
| `/[locale]/planner` | Trip planner (rule-based for now, see `src/lib/planner.ts`) |
| `/[locale]/saved` | Saved offers |
| `/[locale]/login`, `/register` | Sign in / sign up as traveller or partner (`?role=partner`, `?next=`) |
| `/[locale]/partner` | Partner dashboard (partner accounts only) |
| `/[locale]/partner/new` | 6-step form to add an offer: basics, description, price & season, photos, documents, review |

Demo accounts: buttons on the sign-in page.

## Structure

```
src/app/[locale]/…     pages (server components; SEO metadata per page)
src/components/        UI (client components where there is state)
src/lib/api.ts         ALL server calls — the only file to change when the backend arrives
src/lib/data.ts        sample listings (EN + RU)
src/lib/types.ts       domain types: Listing, User, ListingDraft, PartnerListing
src/lib/scene.ts       illustrated placeholders instead of photos
src/i18n/              dictionaries, plural rules, money format
```

## Connecting the backend

Set `NEXT_PUBLIC_API_URL` and implement the endpoints in `docs/API.md`.
Until then, users, partner offers and saved items are kept in the browser's localStorage.

Everything shown (offers, prices, reviews, dashboard numbers) is **sample data**.
