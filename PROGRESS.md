# Progress and handoff

Read with `CLAUDE.md`. Last updated: 2026-12-16 (22-point adjustment).

## The 2026-12-16 adjustment

All 22 points of `list-terakhir.txt` are built; the decisions are in `CLAUDE.md` section 0.

Assumptions to confirm:
- English at `/` (Indonesian at `/id`), no language auto-detection.
- The folder `map` named in point 19 does not exist; the live reference site was used instead.
- On phones the events arc becomes a swipe row.

Changed on 2026-12-19 (splash): rebuilt after alche.studio: construction lines, traced mark, typed tagline, glowing light, burst with colour split and flash into the corridor. Verified: lint, typecheck, 18 unit tests, `npm run build`; frames captured in headless Edge at 1440x810 (home) and 390x844 (/about).

Changed on 2026-12-19 (follow-up, 5 points): "2027" on its own line; logo card particles fly into the booth card as a tile mosaic; no strand seam between bands; "Why brands" filled by swaying lines; /booths ring spins until two booths land in the two columns (as on weflash.studio/projekte). Verified: lint, typecheck, 18 unit tests, `npm run build`; motion checked frame by frame in headless Edge with Playwright.

Changed on 2026-12-19 (owner's 7 points, see CLAUDE.md section 0): strand outlines "Why brands"; clean footer word; smaller type on laptops; logo card dissolves along a sweeping front after a pause; Booths and Partners in the navbar; /booths flies through the ring into the columns. Verified: lint, typecheck, 18 unit tests, `npm run build`, no horizontal overflow at 375/768/1024/1366 px on every page. Motion quality (corridor dissolve, /booths flight) could not be judged in the throttled preview pane: check on a real browser.

Changed on 2026-12-18 (third follow-up): no hairline between dark bands on scaled screens (bands overlap by a pixel); footer p fully visible; the strands gather into one line that opens into the "Why brands come back" heading; strands sway and run faster while scrolling; home booth photos swirl in from the top right and drop away; /booths rebuilt after weflash.studio/projekte; grey map streets with blue routes.

Changed on 2026-12-18 (second follow-up): strands trail the scroll and fuse into the dark bands without separate passage blocks (no white seam); footer word with glass outlines (ref. jacksonciek.my.id), p no longer cut; page intro rebuilt after tibdigital.com.

Changed on 2026-12-18 (follow-up): no pointer light in the corridor; clicking the booth card flies into the booth and opens the booth plan.

Changed on 2026-12-18 (owner's 16 points): strands reach the bottom edge, merge into the dark bands and come out again, and draw the "Why brands come back" heading; shorter problem-first corridor copy; tidy booth grid and new title; closer, larger reasons, no badges, logo back to the navbar; gradients brand list → map → footer and on inner pages; full-screen map; footer word light; plain 3D booth drawing; no strands on inner pages; own language menu; page intro without idle wait.

Changed on 2026-12-17 (owner feedback): light strands grow with the scroll; booths collage on a dark band and a fly-through photo cloud on `/booths`; new track-record cards; realistic fireworks; the map starts zoomed out; page intro shortened to about 0.55 s; larger tap targets and 16 px selects on phones.

Verified on 2026-12-16: lint, typecheck, 18 unit tests, `npm run build`, and 4 Playwright tests (run with Edge: the matching Playwright Chromium is not installed). Every page was viewed on the production build with no console errors; home also at 390 px and with reduced motion. Laptop with Intel UHD graphics, 1440x900: corridor about 36-48 fps, everything else 60 fps.

## The 2026-12-11 rework (owner decisions)

- Events, booth plans and contact details are **content in code** (`src/content/`). The admin, login, media worker, watermark pipeline, registrations table and Docker/pnpm setup were removed. npm is the package manager.
- Supabase only stores event photos/videos: public bucket `event-media`, files in `<event-slug>/`, uploaded by the owner (already watermarked). Migration: `supabase/migrations/20261211000100_photo_storage_only.sql`.
- Booth registration (upcoming event only): pick a booth on the plan, submit, an email goes to the EO via **Resend**, then the browser opens a plain WhatsApp chat. Visitor and client forms are gone; collaboration goes through the contact page (WhatsApp, email, office map).
- Public routes: `/`, `/events`, `/events/[slug]`, `/services`, `/about`, `/contact`, `/privacy`. `/portfolio`, `/register` and `/admin` were removed. (`/partners` came back and `/booths` was added on 2026-12-16.)

## Verified on 2026-12-11

Lint, typecheck, 18 unit tests and `npm run build` pass. Checked in the browser (desktop and 375 px): home, events dropdown, page intro, event page, booth selection (available fills the code, sold shows the brand and blocks), gallery placeholders, contact, mobile menu.

## Open items

1. Migration ran on the cloud project on 2026-12-11 (old tables gone; `event-media` bucket and read policy verified). The old, empty buckets (`originals`, `media`, `models`, `brand-assets`) were deleted in the dashboard the same day; only `event-media` remains.
2. **Gallery listing needs a JWT key.** The Storage list API rejects the new `sb_publishable_…` key ("Invalid Compact JWS"), so galleries show placeholders even after upload. The new secret key is rejected too (tested 2026-12-16). Fix: put the project's legacy `anon` key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Resend: set `RESEND_API_KEY`, `BOOTH_NOTIFY_TO` and a verified `BOOTH_NOTIFY_FROM` domain. The submit flow (email content, then WhatsApp) was tested on 2026-12-16 against a local stand-in for Resend; real delivery still needs the key.
4. Placeholders to replace: brand logos (`src/content/partners.ts`), event photos, WhatsApp number and email (`src/content/site.ts`), CPEE 2027 dates and real floor plan (`src/content/booths.ts`), dates/venues of flagship events, socials. Facts to confirm: `messages/REVIEW.md`.
5. Real Turnstile keys before launch (test keys now).
6. 3D atrium tour for CPEE 2027 (built last; a drawn booth holds its slot at the end of the corridor).
7. Performance measurement on a throttled mid-range phone (CLAUDE.md 6.9) has not been done.
8. Nothing is committed.
