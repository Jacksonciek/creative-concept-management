# Progress and handoff

Read with `CLAUDE.md`. Last updated: 2026-12-11 (site rework).

## The 2026-12-11 rework (owner decisions)

- Events, booth plans and contact details are **content in code** (`src/content/`). The admin, login, media worker, watermark pipeline, registrations table and Docker/pnpm setup were removed. npm is the package manager.
- Supabase only stores event photos/videos: public bucket `event-media`, files in `<event-slug>/`, uploaded by the owner (already watermarked). Migration: `supabase/migrations/20261211000100_photo_storage_only.sql`.
- Booth registration (upcoming event only): pick a booth on the plan, submit, an email goes to the EO via **Resend**, then the browser opens a plain WhatsApp chat. Visitor and client forms are gone; collaboration goes through the contact page (WhatsApp, email, office map).
- Public routes: `/`, `/events`, `/events/[slug]`, `/services`, `/about`, `/contact`, `/privacy`. `/portfolio`, `/partners`, `/register` and `/admin` were removed.

## Verified

Lint, typecheck, 18 unit tests and `npm run build` pass. Checked in the browser (desktop and 375 px): home, events dropdown, page intro, event page, booth selection (available fills the code, sold shows the brand and blocks), gallery placeholders, contact, mobile menu.

## Open items

1. Migration ran on the cloud project on 2026-12-11 (old tables gone; `event-media` bucket and read policy verified). The old, empty buckets (`originals`, `media`, `models`, `brand-assets`) were deleted in the dashboard the same day; only `event-media` remains.
2. **Gallery listing needs a JWT key.** The Storage list API rejects the new `sb_publishable_…` key ("Invalid Compact JWS"), so galleries show placeholders even after upload. Fix: use the project's legacy `anon` key, or list server-side with a server-only key.
3. Resend: set `RESEND_API_KEY`, `BOOTH_NOTIFY_TO` and a verified `BOOTH_NOTIFY_FROM` domain. The full submit flow was not tested (no key).
4. Placeholders to replace: WhatsApp number and email (`src/content/site.ts`), CPEE 2027 dates and real floor plan (`src/content/booths.ts`), dates/venues of flagship events, socials. Facts to confirm: `messages/REVIEW.md`.
5. Real Turnstile keys before launch (test keys now).
6. 3D atrium tour for CPEE 2027 (built last; the hero shows a tilted 2D plan as its slot).
7. Performance measurement on a throttled mid-range phone (CLAUDE.md 6.9) has not been done.
8. Nothing is committed.
