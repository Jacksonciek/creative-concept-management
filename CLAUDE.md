# Creative Concept Management — Event Organizer Website

Project brief and working agreements for Claude Code. This file is the source of truth for scope and decisions. If something here conflicts with reality or looks wrong, say so before deviating. Update this file when decisions change.

The EO's name is **Creative Concept Management**. Colors are defined by reference (see 6.12.1). Its logo and fonts have not been provided yet (see section 9).

---

## 0. Rework of 2026-12-11 (overrides anything below that conflicts)

The owner reworked the site. Where the sections below still describe the admin, the database model, the worker or the three registration forms, this section wins.

- **No admin, no login.** Events, booth plans, contact details and static copy are content in code (`src/content/events.ts`, `booths.ts`, `site.ts`, `messages/*.json`).
- **Supabase stores only event photos/videos**: public bucket `event-media`, files under `<event-slug>/`, uploaded and watermarked by the owner. No tables, no worker, no watermark code. Migration `20261211000100_photo_storage_only.sql`. Galleries are Pinterest-style masonry with rounded placeholder tiles until photos exist.
- **Booth registration only** (upcoming event with a floor plan): pick a booth, submit, email to the EO via **Resend**, then a plain `wa.me` chat opens. Nothing is stored. Visitor/client forms were dropped; collaboration goes through `/contact` (WhatsApp, email, embedded office map).
- Routes: `/`, `/events`, `/events/[slug]`, `/booths`, `/partners`, `/services`, `/about`, `/contact`, `/privacy`. Removed: `/portfolio`, `/register`, `/admin`.
- Rework of 2026-12-16 (owner's 22-point list, verbatim in `list-terakhir.txt`; it replaces the 2026-12-14 home intro notes, and 6.12 where they differ):
  - **Languages**: English is the main language, at the root (`/`); Indonesian lives at `/id`, Chinese at `/zh-CN`. No automatic language detection, so search engines and visitors always get the URL they asked for.
  - **Routes added**: `/booths` (every booth, newest first) and `/partners` (logo grid).
  - **Splash** (ref. alche.studio, `splash/`): construction lines draw the (CC) mark with a progress bar, then a colourless ripple opens the corridor, which flies in from far away. Once per session; `motion/splash.tsx`, `splash-bus.ts`.
  - **Home order**: corridor, which ends on the upcoming event (left) and the 3D booth slot (right, drawn placeholder in `matrix-card.ts`) → fade to white → statement → fireworks and four track-record cards → events on an arc → booth photos → What we do → How we work → Why brands come back and three logo rows → Medan map → footer. The "Who are you here as today?" part and everything after it up to the footer were removed.
  - **Corridor** (ref. skhiladze.com, `intro/`; `intro-corridor.ts`, `brand-intro.tsx`): five static middle cards (three short problems, one card with the answer, then the logo card with "Introducing") with a flowing gradient (`flow-glsl.ts`), one light colour per card, large hanging wall cards that sway. The racks are dark on their own: the light sits behind the card in front and near the pointer, as on the reference. The last card breaks into particles and the logo flies to the navbar.
  - **Light strands** (`garis/`, `ccm-background-line/`): `motion/line-field.tsx`. One WebGL context draws all strands in page space, from the upcoming event to the footer. The strands always reach the bottom edge, trail a little behind the scroll and settle when it stops, and their light runs faster while the page moves (ref. `ccm-background-line/`). They run on the white parts only: they do not spread near a dark band, they simply run on behind it and are covered by its darkening gradient, and come out of the dark again after it (bands marked `data-line-in` / `data-line-out`, whose own gradient reaches past their edge, so no extra block and no white seam), and they end by drawing the "Why brands come back" heading (`data-line-stop`, `.line-ink`). No strands on the other pages, the map or the footer.
  - **Booths** (`foto/`): the home part ("Booths that pull a crowd", no city names) is a dark band where random booths come in from the top right, swing round in a closing circle into a tidy two-row grid and later drop away downwards (`motion/scatter.tsx`, ref. weflash.studio); `/booths` (ref. weflash.studio/projekte) opens with the title in a slowly turning ring of booth photos that pop up one by one in a random order (`booths/cloud-reveal.tsx`), which sinks into the dark on scroll; then every booth, in order (newest first, undated last), rises tipped back into two staggered columns. Rounded placeholders without the year until photos exist.
  - **Track record**: realistic canvas fireworks (`motion/firework-show.tsx`: peony, chrysanthemum, willow, ring, crossette and crackle shells, spark trails, glitter, smoke, paper confetti), then four square cards with a white outline and a hard coloured shadow.
  - **Why brands come back** (`brands-come-back/`): the words fly off, the navbar logo flies to the middle, four large reasons gather close round it and leave again, then the logo flies back to the navbar.
  - **Scroll scenes**: `motion/scroll-scene.tsx` sets `--p` (pinned scene) or `--at`/`--now`/`--s` (sticky steps); `globals.css` derives every movement. Without motion everything shows its final state.
  - **Dark bands** carry `data-dark`; the navbar and the WhatsApp button switch to dark glass over them. Their edges are straight: every passage between white and dark is a gradient (Dawn, LineZone, `.dusk` before the map, the top of the footer after a white page).
  - **Footer**: the big "Creative Concept" is faint; round the pointer its letters light up as glassy blue outlines over a pool of light, and the light walks along the word on its own when the pointer is away (`site/footer-word.tsx`, ref. jacksonciek.my.id).
  - **3D booth slot** shows the drawn booth plainly, with no hover effect. Clicking it flies the camera into the booth (card to the middle, fills the screen, pushes into the room) and lands on the event's booth plan (`home/booth-dive.ts`). The corridor has no pointer light.
  - **Language menu** is our own (`site/language-switcher.tsx`), not the browser's select.
  - **Map**: starts with the whole city seen from above (filling the screen edge to edge; `home/map-fit.tsx` measures it), draws the three routes in blue over grey streets, then tilts and zooms in on the office. Real Medan streets (`public/map/medan-streets.svg`, `content/medan-map.ts`). The "© OpenStreetMap contributors" credit is a licence requirement and must stay.
  - **Track record numbers** are computed from `content/events.ts` (`lib/events/record.ts`), without the event still to come.
- Rework of 2026-12-19 (owner's 7 points):
  - **Why brands come back**: the gathered strand traces the outlines of "Why brands" (traced from the filled text with marching squares, so no overlapping glyph contours), then the text fills in (`home/line-word.tsx`).
  - **Footer word**: plain lit letters, no text stroke (the stroke drew the glyphs' inner overlaps).
  - **Sizes**: from 1024px the root font scales from 14px (1366px screens) to 16px (about 1840px); the largest display headings are smaller and capped by screen height. Phones and tablets keep 16px.
  - **Corridor**: a pause on the logo card before it breaks up; the card is eaten by a bright front sweeping left to right, each grain turning into its particle as the front passes (`DISSOLVE_SWEEP`/`DISSOLVE_SCATTER` shared by `intro-corridor.ts` and `brand-field.ts`); the particles still settle on the booth card.
  - **Navbar**: Events (menu), Booths, Partners, Services, About, Contact; the link row shows from 1024px, below that the menu panel (which also lists Home).
  - **/booths**: one camera move: it flies through the photo ring past the title, and the booths come out of the depth into the two columns (`booths/depth-list.tsx`).
- Follow-up of 2026-12-19 (owner's 5 points; replaces the matching lines above):
  - **Upcoming event title**: the edition ("2027") sits on its own line under the name.
  - **Logo card particles** fly to the booth card and land as its square tiles (a mosaic of the drawn booth), which then hands over to the card (`brand-field.ts`, `matrix-card.ts`).
  - **Strand seam**: all strand canvases share one scroll state, and the strands in a dark band are clipped to that band, so two canvases never overlap into a hard line (`motion/line-field.tsx`).
  - **Why brands come back**: swaying lines fill the letters row by row from the middle outwards, thicken into solid letters, and the real text takes over (`home/line-word.tsx`). No outline tracing any more.
  - **/booths** (studied on weflash.studio/projekte with Playwright): scrolling spins the ring on until the first two booths come round to the front below the title; the other photos and the title sink into the dark, and those two grow, straighten and land on the first two places of the two-column list; the rest of the list rises in as it scrolls in (`booths/booth-ring.tsx`; `cloud-reveal.tsx` and `depth-list.tsx` were removed).
  - **Splash** (studied on alche.studio with Playwright): hairline construction lines run in across the screen in pairs, the (CC) outline is traced over them (no tagline), the lines fade and the outline glows, a small light wakes in the middle of the mark, then the light bursts: the mark splits into blue and cyan copies and rushes at the camera, a flash floods the screen and the corridor opens out of it with a colour-split, bright-rimmed ripple (`motion/splash.tsx`, `intro-corridor.ts`).
- Follow-up of 2026-12-19, later (owner's 3 points; replaces the matching lines above):
  - **Splash plays on every full page load** (refresh or typed URL), not once per session; internal navigation gets only the page intro.
  - **No blue light in the splash**: the orb, the blue/cyan split, the flash and the rings are gone; the outline simply fades out and the next screen opens (corridor ripple on home, round opening elsewhere). Blue light belongs to the corridor only.
  - **Page intro** shortened to about 0.6 s, same frame sequence (`intro_every_pages/`).
  - **Scroll reveals follow the scroll** (`[data-reveal]` up/blur/lines/photo): CSS scroll-driven animations (`animation-timeline`), complete about a third of a screen after the element comes in, reversed when scrolling back; `--reveal-i` staggers a row by scroll distance. Browsers without support keep the one-shot timed reveal (RevealObserver).
- Visual direction: sections alternate between near-black navy and white (rhythm of tibdigital.com) in the expandmarketing.io palette: `#020c13 #1b4d7d #005cff #01a2ff #00b8ff #00e0ff #003fd1` and white. Liquid glass for the navbar, cards and buttons; page intro from `intro_every_pages/` and tibdigital.com in blue, about 0.9 s: the page blurs into the dark with a tagline, a glow rises to fill the screen, fades back to the dark, and the new page comes into focus from blurred (the route is requested while the glow rises; links prefetch on hover).
- Package manager is **npm**; Docker, pnpm and the media worker were removed.
- Brand: logos in `public/brand/`, favicon/icons in `src/app/`. CCM was established in 2022 (first event: CPEE 2023).

---

## 1. What we are building

A website for an event organizer (EO) that designs and produces entire events, booths and related work. The EO has delivered events in Medan, Batam, Jakarta and other cities.

**Two audiences, equally important:**
1. **Event visitors and exhibitors**: served mainly by the hero (the upcoming event), event pages, the booth explorer and registration.
2. **Prospective clients** (people who might hire the EO): served by the portfolio, services, about/team, client logos and a permanent "Konsultasi Acara" call to action in the navbar.

**Languages:** the public site is available in **Indonesian (default), English and Simplified Chinese (简体中文)**, selectable by the visitor (see 6.11). The admin UI is in Bahasa Indonesia (assumption, see section 9). Code identifiers, comments and commit messages are in English. No user-facing string is hard-coded; everything goes through message files.

---

## 2. Decisions already made (do not re-litigate)

- Flow: splash screen, then straight into the latest upcoming event with a 3D visual.
- 3D visuals are built in Blender and exported as GLB. **3D is only for the latest upcoming event**, not for every event. Past events use photos and videos.
- A history/portfolio list of events the EO has run, with photos and videos.
- An admin page where EO staff upload photos and videos themselves. Uploaded media gets a **watermark**.
- Booth/expo registration: people can register directly on the site, and/or continue via WhatsApp.
- A 3D booth explorer (booth layout) showing which brands have booths.
- **Visitor registration is data entry only**: no ticketing, no QR check-in, no payment.
- **Backend is Supabase.**
- **No blog.**
- Three registration intents, each with its own short form: visitor, exhibitor, client.
- Booth statuses: available, reserved, sold (sold shows the brand).
- Event lifecycle (upcoming, ongoing, past) drives what the hero and lists show.
- Public site must be server-rendered for SEO (people will search "event organizer Medan" and similar).
- The EO's name is Creative Concept Management.
- The public site is trilingual: Indonesian, English and Simplified Chinese. The visitor chooses the language.
- WhatsApp links open a plain chat. **No prefilled message templates.**
- **The admin is deliberately small: events CRUD and media (photos/videos) CRUD, nothing else.**
- **The 3D scene is built last**, after the rest of the site works. Until then the hero uses a fallback visual.
- The audience is in Indonesia, so WhatsApp is the main contact channel. People outside Indonesia are pointed to email.
- Video storage and delivery will be decided later. Keep media storage behind a small abstraction so the provider can change.
- Visual direction, motion references and the color palette source are defined in 6.12.
- The Phase 1 hero uses the gradient visual (6.12.2) until the 3D scene exists.
- The home page has an events showcase of the events the EO has run and will run (6.12.6).
- Partner logos are static content shown as two marquee rows with a "view more" page (6.12.10).
- Development uses a Supabase cloud project, not a local Supabase: Docker is not used (owner decision, 2026-12-11, replacing the earlier local-first plan).
- All three build phases in section 8 are to be completed, Phase 3 included (owner decision, 2026-12-11).
- The page intro (6.12.11) is a transition that plays on every internal navigation, in our own palette (not the reference's green).

## 3. Explicitly out of scope

- Blog or news section.
- Ticketing, QR check-in, payments.
- WhatsApp Business API automation (use plain `wa.me` links only).
- 3D scenes for past events or for more than one event at a time.
- Public user accounts or logins (only staff log in).
- Admin screens beyond events and media in Phase 1 (no screens for settings, booths/brands, team, clients, registrations or staff users).
- Languages other than Indonesian, English and Simplified Chinese (for example Traditional Chinese).
- Copying code, copy text, images or logos from the reference sites in 6.12.

---

## 4. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript (strict) | SSR/SSG for SEO, Server Components by default, Server Actions for forms and admin mutations |
| Styling | Tailwind CSS | Design tokens as CSS variables; palette defined by reference (6.12.1), exact values pending |
| UI primitives | shadcn/ui (Radix) | Mainly for admin forms, dialogs and tables |
| Animation | Motion (framer-motion) | Splash, transitions and scroll reveals (6.12); must respect `prefers-reduced-motion`. Add Lenis or GSAP only when Motion cannot do the effect |
| 3D | `three`, `@react-three/fiber`, `@react-three/drei` | Check version compatibility with the installed React version before installing |
| Forms | React Hook Form + Zod | Share Zod schemas between client and server |
| i18n | `next-intl` | Locales `id` (default), `en`, `zh-CN`; message files plus translatable content fields in the database (see 6.11) |
| Backend | Supabase (Postgres, Auth, Storage, RLS) | Migrations in `supabase/migrations`, types via `supabase gen types typescript` |
| Supabase client | `@supabase/supabase-js`, `@supabase/ssr` | On the server, verify sessions with `auth.getUser()`, not `getSession()` |
| Media worker | Node.js + TypeScript, `sharp`, FFmpeg, Docker | Separate service from the Next.js app (see 6.7) |
| Anti-spam | Cloudflare Turnstile + honeypot field | Verified server-side |
| Testing | Vitest (unit), Playwright (e2e) | Plus RLS checks (see 10) |
| Hosting | Next.js app on Vercel (or any Node host); worker on a container host (e.g. Fly.io, Railway, Render or a small VPS) | Domain pending |
| Package manager | pnpm | |
| Developer tooling | `@gltf-transform/cli` | Used offline to optimize GLB files, not at runtime |

Use latest stable versions and verify against current official docs at install time. Library APIs and Supabase key naming change (Supabase is moving between `anon`/`service_role` and `publishable`/`secret` key naming): use whatever the project dashboard shows and check the current docs.

---

## 5. Information architecture

### Public routes

All public routes live under a locale segment (`/[locale]/...`, where locale is `id`, `en` or `zh-CN`; follow `next-intl` docs for the exact prefix scheme). `/admin` is not localized. The table lists routes without the locale prefix.

| Route | Purpose |
|---|---|
| `/` | Home (section order below) |
| `/events` | Upcoming and ongoing events |
| `/events/[slug]` | One page template for every event; content adapts to phase (see 6.6) |
| `/portfolio` | Past events with filters (city, year, event type) |
| `/partners` | Full partner/client logo grid (assumption, section 9 item 20) |
| `/services` | What the EO does |
| `/about` | Company and team |
| `/contact` | WhatsApp (primary), email (for people outside Indonesia), address, social links |
| `/register` | Intent selector: "Saya ingin..." then datang ke event / sewa booth / pakai jasa EO |
| `/register/visitor`, `/register/exhibitor`, `/register/client` | The three short forms |
| `/privacy` | Kebijakan Privasi |

### Home section order

1. Splash/preloader
2. Hero: featured upcoming event with CTAs (gradient fallback visual in Phase 1, 3D in Phase 2)
3. Events showcase: upcoming and past events (replaces the former "Upcoming events" and "Portfolio highlights" sections, see 6.12.6)
4. Stats bar
5. How it works (numbered steps, see 6.12.7)
6. Services (flow line, see 6.12.8)
7. Booth explorer (3D, Phase 2) for the featured event
8. Our Partners (two marquee rows, see 6.12.10) and cities covered
9. Contact CTA

### Global elements

- Navbar with a permanent "Konsultasi Acara" button (clients' entry point).
- Language switcher (Indonesia / English / 简体中文) in the navbar.
- Floating WhatsApp button on every page (plain chat link, no prefilled text).
- Footer: WhatsApp, email, social media, office address, link to Kebijakan Privasi.

### Admin routes (staff only)

`/admin/login`, `/admin` (events list), `/admin/events/new`, `/admin/events/[id]` (edit event), `/admin/events/[id]/media` (media manager).

---

## 6. Behavior specs

### 6.1 Splash / preloader

- It is a real preloader, not decoration: it waits for the hero assets (including the GLB when applicable) or a maximum timeout, whichever comes first.
- Duration target 1.5 to 3 seconds. Always provide a skip button.
- Show once per browser session.
- Respect `prefers-reduced-motion` (skip or simplify).

### 6.2 Hero and event lifecycle

Phase is **derived from dates**, not stored: compare today's date in `Asia/Jakarta` with `start_date` and `end_date` (single-day events: `end_date = start_date`).

- `upcoming`: today < `start_date`
- `ongoing`: `start_date` <= today <= `end_date`
- `past`: today > `end_date`

**Hero event selection** (published events only; ongoing events stay eligible until `end_date`, an assumption to confirm):
1. Events with `is_featured = true`; if several, the one with the earliest `start_date`.
2. Otherwise the nearest upcoming/ongoing event by `start_date`.
3. If there is none: show the **fallback hero** (the gradient visual of 6.12.2 by default; optionally a showreel video, static image set, or a generic 3D scene, configured in `site_settings`).

The hero shows a single event. Other upcoming events appear in the events showcase (6.12.6) and on `/events`.

The hero must render meaningful server-side HTML without 3D: event title, dates, city, and CTAs. 3D is progressive enhancement.

**CTAs:** primary depends on `registration_open` ("Daftar" / "Sewa Booth"); secondary is "Konsultasi Acara" for clients.

### 6.3 3D scene (Blender to web)

- **The 3D scene is built last** (Phase 2). Until it exists, the hero shows a fallback visual (the gradient visual of 6.12.2, optionally a poster image, render or showreel) for the featured event, and the booth explorer is not shown.
- Authored by the site developer in Blender, not by EO staff. **Each new event needs a new scene, so plan lead time per event.** Use a reusable hall template with modular booths to speed this up.
- Pipeline: Blender, export GLB, optimize with `gltf-transform` (Draco or Meshopt compression, texture resizing), upload via admin to the `models` bucket, set `events.model_path`.
- Performance guidelines (initial targets, adjust after measuring): hero GLB around 5 MB or less compressed, textures at 2048 px or less, bake lighting where possible.
- Render the `<Canvas>` inside a Client Component loaded with `next/dynamic` and `ssr: false`; lazy-load after first paint.
- **Fallback to a static image or poster** when WebGL is unavailable, on `prefers-reduced-motion`, on `Save-Data`, and on low-end devices (best-effort detection).
- 3D content is not indexable: all important text must also exist as plain HTML.

### 6.4 Booth explorer

- Uses the featured event's GLB. **Convention (finalize when the first model exists):** each booth is a mesh named `booth_<CODE>` (e.g. `booth_A01`) where `<CODE>` equals `booths.code`.
- Status colors/markers: available (Tersedia), reserved (Dipesan), sold (Terjual). Because lighting may be baked, show status with outline, tint overlay or separate marker objects rather than recoloring base materials.
- Clicking a booth opens a panel: code, size (if set), status, and for sold booths the brand (name, logo only if `is_logo_approved`). For available booths, a CTA "Daftar booth ini" opens the exhibitor form with the booth code prefilled.
- Booth data is the only dynamic part of the 3D layer. One model is reused; booths are mapped to brands through data, no Blender needed. **The admin does not edit booths or brands for now** (admin = events and media only): the developer maintains those rows (e.g. in the Supabase dashboard). Revisit when the 3D phase starts (section 9).
- If the 3D model is delayed, an interactive 2D SVG floor plan reading the same `booths` data is an acceptable stepping stone.

### 6.5 Registration (three intents)

One entry point, three short forms, one `registrations` table:

| Intent | Who | Default fields (confirm with EO) |
|---|---|---|
| `visitor` | Event visitors | full name (required), WhatsApp number (required), email (optional), city (optional). Data only. |
| `exhibitor` | Booth renters | name, company/brand, category, WhatsApp, email, event, preferred booth (optional), message |
| `client` | Prospective clients | name, company, WhatsApp, email, event type, city, approximate date, message |

- Every form requires a consent checkbox; store `consent_at` and `consent_version`.
- **Submission path:** forms post to a Next.js Server Action or route handler that validates with Zod, verifies the Turnstile token, then inserts using the server-side Supabase client. Anonymous users have **no** direct database access to `registrations`.
- After submit: confirmation screen plus a WhatsApp button that opens a plain chat (`https://wa.me/<number>`, number as digits only in international format, e.g. `62...`, no `+` and no leading `0`). **No prefilled text.** The registration is already stored in the database, so staff have the context.
- Registration `status` values: `new`, `contacted`, `approved`, `rejected`, `closed`. In Phase 1 no admin screen changes them (admin = events and media only); they exist so a registrations screen can be added later without a schema change. Booth assignment is done by the developer for now (see 6.4).

### 6.6 Event page and portfolio

One template at `/events/[slug]` for all events; content adapts to phase.

- **Upcoming/ongoing:** details (date, venue, map), exhibitor info (why exhibit, how to book, FAQ), booth explorer (if the event has a model), exhibitor list, register CTAs.
- **Past:** case-study layout: client, city, date, scope tags (e.g. concept, booth design, production, management), stats (visitors, exhibitors, booths), gallery, video.
- `/portfolio` lists past events, filterable by city, year and event type.
- Event types are an editable lookup table (not a Postgres enum). Suggested initial values, editable: expo, mall booth, roadshow, activation, corporate, other.
- Past events keep photos/videos; optionally keep a render or short video of the old 3D scene as an archive.

### 6.7 Media upload and watermark pipeline

**The watermark must be applied server-side.** A CSS overlay is trivially removable. Originals are never exposed publicly.

Flow:
1. Staff select files in the admin. The browser uploads **originals directly to Supabase Storage** (private `originals` bucket) using signed upload URLs; use resumable (TUS) uploads for large files per Supabase docs. Do not route large files through Vercel functions.
2. A `media` row is created with `status = 'pending'`.
3. The **worker** claims jobs via a SQL function (`claim_next_media()`) using `FOR UPDATE SKIP LOCKED` and processes them. Trigger by polling, or by a Supabase Database Webhook (decide at implementation).
4. Output goes to the public `media` bucket; the row becomes `ready` (or `failed` with an error message and a retry button in admin).

**Images** (sharp): auto-orient, resize to responsive widths (initial default 480/960/1600, adjust), convert to WebP, composite the watermark, **strip metadata (EXIF/GPS)**, generate a thumbnail.

**Videos** (FFmpeg): transcode to MP4 (H.264 + AAC) with `-movflags +faststart`, cap resolution (initial default 1080p), overlay the watermark, and **generate a poster frame that is also watermarked**. A starting point (test against the installed FFmpeg version; scale the watermark relative to video width):

```
ffmpeg -i in.mp4 -i watermark.png \
  -filter_complex "[1:v]format=rgba,colorchannelmixer=aa=0.5[wm];[0:v][wm]overlay=W-w-24:H-h-24" \
  -c:v libx264 -preset medium -crf 23 -c:a aac -movflags +faststart out.mp4
```

**Validation:** check file type by content (not just extension), enforce size limits client- and server-side, reject unsupported formats with clear Indonesian error messages.

**Caveats to keep in mind:**
- A watermark deters casual reuse; it cannot prevent screen recording.
- Video storage and bandwidth are the riskiest cost area. Check Supabase plan limits (max file size, storage, egress) before committing. Fallbacks: Cloudflare R2 for video delivery, or a video platform with built-in watermarking (verify features and pricing at decision time). The owner decided to settle this later (section 9): keep media storage behind a small abstraction so the provider can change without touching the admin or the processing pipeline.
- Watermark appearance (logo or text, position, opacity, scale) is configurable in `site_settings` (maintained by the developer, not from the admin); values are pending EO input.

### 6.8 Admin

**Scope (owner decision): events CRUD and media (photos/videos) CRUD, nothing else.**

- Staff only, email + password via Supabase Auth. **Disable public sign-ups**; create staff users by invite or from the Supabase dashboard. Single role: any user with a `profiles` row is staff.
- **Events (create, read, update, delete):** title, summary and description (Indonesian required; English and 中文 optional via language tabs), event type, city, scope of work, venue, map URL, start and end date, client name, counts (visitors, exhibitors, booths), and the flags published / featured / registration open. The cover image is chosen from the event's media. A 3D model upload field is added in Phase 2.
- **Media per event (create, read, update, delete):** upload multiple images and videos with progress (resumable uploads for large files); see processing status (`pending`, `processing`, `ready`, `failed`) and retry failed items; edit captions (three languages); reorder; set the cover; delete.
- **Deleting** an event or a media item asks for explicit confirmation in a dialog. Deleting a media item removes its original and processed files from storage. Deleting an event removes its media files but keeps its registrations (`event_id` set to null).
- **Not in the admin** (maintained by the developer for now): site settings (stats bar, contact details, social links, hero fallback, watermark configuration), team, clients, booths and brands, staff users, and registrations (see section 9).
- Content that rarely changes (services, about) is static in code.
- Protect `/admin` with middleware **and** re-check auth inside every Server Action and route handler. Never rely on middleware alone.
- After admin mutations, revalidate the affected public pages (`revalidatePath` / `revalidateTag`).

### 6.9 SEO and performance

- Server-rendered or statically generated pages with ISR and on-demand revalidation.
- `generateMetadata` per page, `sitemap.ts`, `robots.ts`, canonical URLs, Open Graph images.
- Multilingual SEO: `hreflang` alternates for `id`, `en`, `zh-CN` (plus `x-default`), localized metadata and sitemap entries per locale, correct `<html lang>`.
- JSON-LD: `Organization` site-wide; `Event` for real upcoming events only.
- `next/image` with `images.remotePatterns` configured for the Supabase Storage host; `alt` text from captions.
- Mobile-first. Test with CPU/network throttling, since many visitors use mid-range phones on mobile data. Track a performance budget and report measurements.
- Accessibility: semantic HTML, keyboard focus, sufficient contrast, reduced-motion support.

### 6.10 Privacy and security

- Privacy page (Kebijakan Privasi) and explicit consent on every form. Indonesia's Personal Data Protection law (UU No. 27 Tahun 2022) applies to collecting names and phone numbers. This is not legal advice: the EO should have the policy text reviewed by someone qualified.
- Collect the minimum personal data needed; define a retention period (pending).
- Secrets: the Supabase service-role/secret key is server-only and never reaches client code. Provide `.env.example`; never commit secrets.
- Brand logos and event photos with identifiable people: get permission (see section 9).

### 6.11 Multilingual (Indonesian, English, Simplified Chinese)

- **Locales:** `id` (default), `en`, `zh-CN`. Use `next-intl`; follow its current docs for routing, middleware and server/client usage. Keep `/admin` outside locale routing.
- **Language selection:** the visitor can switch language at any time from the navbar. On first visit the default may follow the browser's `Accept-Language` (falling back to `id`); persist the choice in a cookie. Confirm this behavior (section 9).
- **UI strings:** all text lives in `messages/id.json`, `messages/en.json`, `messages/zh-CN.json`. The Indonesian labels quoted in this file (e.g. "Konsultasi Acara", "Tersedia", "Dipesan", "Terjual") are reference strings: each needs an equivalent in all three files. Never hard-code copy in components.
- **Chinese text must be Simplified Chinese**, not Traditional. Mark any machine-written copy so it can be reviewed, and have all Chinese copy reviewed by a native speaker before launch.
- **Database content is translatable too** (`*_i18n` JSONB fields, see section 7). Indonesian is required; English and Chinese are optional. Fallback order when a translation is missing: requested locale, then `en`, then `id` (assumption, section 9).
- **Admin forms:** language tabs (ID / EN / 中文) on every translatable field, with a visible indicator when a translation is missing. Publishing is allowed with only Indonesian filled in.
- **Formatting:** dates and numbers via `Intl` with the active locale; event dates are interpreted in `Asia/Jakarta`.
- **Fonts:** Latin and CJK need a deliberate strategy because CJK web fonts are large. Start with a system font stack for Chinese; add a web font (e.g. via `next/font`) only if needed and measure the size impact.
- **Layout:** test every page in all three locales. Text length and line breaking differ between Indonesian, English and Chinese, so avoid fixed-width text containers.
- **SEO:** see 6.9 (hreflang, per-locale metadata and sitemap).
- **Legal text:** the privacy policy and consent wording must exist in all three languages, each reviewed by someone qualified (section 9).
- **Registration:** store the language the registrant used (`registrations.locale`) so staff can reply in the right language.

### 6.12 Visual direction and motion

The references below are inspiration for mechanics and layout only. Never copy their code, copy text, images or logos. Before implementing each reference effect, open the reference site, describe the mechanic in your plan in one or two sentences, and implement it with our own stack and assets.

**Global rules for every effect in this section**
- Animate `transform`, `opacity`, `clip-path` and `filter` only. Do not animate layout properties.
- Every effect has a static fallback under `prefers-reduced-motion`. Marquees pause, fireworks do not play, scroll-driven reveals render in their final state.
- Effects below the fold load lazily. Report measured performance on a throttled mid-range phone (section 10, item 6). If an effect fails the budget, simplify it on mobile instead of dropping it silently.
- No new user-facing string is hard-coded. Quoted English headings from the references (for example "THIS IS OUR THING") are working titles, not final copy. Every real string goes through the three message files.

#### 6.12.1 Color system

- Palette source: https://www.expandmarketing.io plus the screenshot `color-pallete.png`. Extract the exact values from both. Do not guess hex codes. If the two disagree, ask.
- Only the palette is borrowed, not the layout, copy or assets of that site.
- Define tokens as CSS variables mapped into the Tailwind theme: base, surface, text, muted text, accent, border, plus gradient tokens (`--gradient-hero`, `--gradient-accent`, and any others visible in the screenshot).
- Solid colors are the default. Gradients are used in selected sections only, as in the screenshot. Do not put gradients behind body text unless contrast passes.
- Check contrast (WCAG AA) for every text/background pair, including text on glass (6.12.3).

#### 6.12.2 Hero background

- Reference: https://propagande.studio (gradient background behavior), recolored with the tokens from 6.12.1.
- This gradient hero is the Phase 1 fallback visual (6.2, section 9 item 8). The Phase 2 3D scene replaces or overlays it for the featured event.
- The hero must still render title, dates, city and CTAs as server-rendered HTML.

#### 6.12.3 Glassmorphism and liquid glass

- Direction: Apple's Liquid Glass look (translucent, refractive, specular edge highlights). References: https://torquestudio.es and https://awmedia.marketing. Verify what the iOS 27 design language actually looks like before matching it.
- Implement with `backdrop-filter` (blur + saturate), a subtle border/inner highlight and a soft shadow. A refraction layer (SVG filter) is optional and only where `backdrop-filter` with SVG filters is supported (Chromium). Safari and Firefox get the blur-only version.
- Use glass on a few surfaces only: navbar, the "Konsultasi Acara" button, cards over imagery, the language switcher, the floating WhatsApp button.
- Limits: no nested `backdrop-filter`, a small number of glass layers per viewport, and no glass over large animated areas on mobile. Provide a solid-color fallback when `backdrop-filter` is unsupported or `prefers-reduced-transparency` is set.

#### 6.12.4 Scroll animation and content placement

- References: https://www.ad.boutique and https://freeagency.ai for scroll-triggered reveals and how content blocks are laid out and paced down the page.
- Use Motion (`useScroll`, `whileInView`) first. Add a smooth-scroll or timeline library (for example Lenis, GSAP ScrollTrigger) only when an effect cannot be done with Motion. State the reason in the plan and verify current docs and licensing.
- Keep native scroll behavior usable: no scroll hijacking that blocks keyboard, anchor links or the browser back button.

#### 6.12.5 Photo reveal

- Reference: https://www.weflash.studio. Every photo that enters the viewport uses the same reveal mechanic from that site (inspect it first). Implement it as one reusable component.
- Applies to portfolio, event and showcase images. Use `next/image`, reserve the aspect ratio to avoid layout shift, and show the final image immediately under reduced motion.

#### 6.12.6 Events showcase on the home page

- Reference: https://skhiladze.com, from the section right after the splash screen through the "What I make" section. Apply that flow to showcasing the events the EO has delivered, instead of "what I make".
- This showcase replaces the former "Upcoming events" and "Portfolio highlights" home sections. `/events` and `/portfolio` stay as the full lists.
- Content: Centre Point Education Expo 2023, Centre Point Education Expo 2024, and upcoming editions through 2027, plus the other events the EO has run. The EO also provides and arranges booths at events, mainly in malls across several Indonesian cities. Show this as part of the showcase.
- Data comes from `events` (section 7). Cover image, title, city, dates and phase badge are read from the database. Past events link to their case-study page, upcoming ones to the registration CTAs (6.6).
- Until the owner supplies real data (section 9 item 16), use seed data clearly marked as placeholder.

#### 6.12.7 Numbered content ("How it works")

- Reference: the section "How it works / From first call to launch" on the reference sites. Locate it, then use its scroll behavior wherever content is numbered: the EO's process steps, and the exhibitor "how to book" steps on event pages.
- Step copy is a placeholder until the EO confirms its real process (section 9 item 19). Suggested basis: the scope tags in 6.6 (concept, booth design, production, management).

#### 6.12.8 Services section

- Section title working copy: "Our Services / THIS IS OUR THING". The scroll experience has a connecting line (flow path) that draws as the visitor scrolls, linking the service items in order.
- The path is an SVG line driven by scroll progress. On mobile it becomes a simple vertical line. Under reduced motion it is drawn in full.
- Service content stays static in code (section 8).

#### 6.12.9 Event address pointer and fireworks

- Reference: https://colorslagarriga.com (address pointer and firework animations).
- Every event page shows an animated address pointer for that event's venue: a pin animation plus address card, with a link to `map_url`. Do not embed a heavy map by default. A stylized SVG map or an image with an animated pin is enough. Coordinates come from `events.venue_lat` and `events.venue_lng` (section 7). Without coordinates, show the address card only.
- Fireworks are a celebratory accent. Assumed placement: the registration confirmation screen and, optionally, a one-time burst on the upcoming-event hero. Confirm in section 9. Draw with canvas or SVG, cap particle count, and pause when the tab is hidden.

#### 6.12.10 Partners

- Home page: two logo rows. The top row scrolls right, the bottom row scrolls left, with a "view more" control. Reference: the "If you've scrolled this far" section of https://www.thelonelypixel.co.uk.
- Before the rows appear, the section uses the entrance reveal from "Copes i bon rotllo" on https://colorslagarriga.com.
- Implement the marquee with CSS animation on duplicated sets. Duplicates are `aria-hidden`. Rows pause on hover and focus, and are static under reduced motion. Provide an accessible text name (`alt`) for every logo.
- Logos are static files in `public/partners/`, listed in a typed array in code (section 8). Only show logos with confirmed permission (section 9 item 7).
- "View more" goes to the `/partners` page (full logo grid), added in section 5 as an assumption.

#### 6.12.11 Page intros

- Follow the folder `intro_every_pages/` (project root, frames 001 to 011) for the entry intro of every page. Read it before implementing, and do not invent intros.
- Mechanic seen in the frames: after a link click the current page dims and a one-line tagline appears centered; a colored glow rises from the bottom until a full-screen curtain covers the page; the curtain recedes and the new page appears with a soft glow at the top before its content shows.
- Plays on every internal navigation (owner decision). The curtain and glow use our palette tokens (6.12.1), not the reference's green. Tagline text per page is pending (section 9 item 22).
- The intro is skippable, short, and replaced by an instant (or plain fade) page change under reduced motion. The splash (6.1) plays on full page loads only (refresh), never on internal navigation.

---

## 7. Data model (Supabase)

Write SQL migrations for the following. Column lists are a sketch: refine while implementing and keep this section in sync.

Translatable text fields are named `*_i18n` and stored as JSONB objects shaped `{ "id": "...", "en": "...", "zh-CN": "..." }`. `id` is required, the others are optional (fallback rules in 6.11). Validate the shape with Zod on write.

- `profiles`: `id` (uuid, FK to `auth.users`), `full_name`, `created_at`. A user with a row here is staff (single role).
- `cities`: `id`, `name_i18n`, `slug`.
- `event_types`: `id`, `name_i18n`, `slug`, `sort_order`.
- `events`: `id`, `slug` (unique), `title_i18n`, `summary_i18n`, `description_i18n`, `event_type_id`, `city_id`, `venue_name`, `venue_address`, `venue_lat` (nullable), `venue_lng` (nullable), `map_url`, `start_date` (date), `end_date` (date), `is_published`, `is_featured`, `registration_open`, `model_path` (nullable, GLB in `models` bucket), `cover_media_id` (nullable), `client_name` (nullable), `visitors_count`, `exhibitors_count`, `booth_count`, `created_at`, `updated_at`. A SQL view (`events_public`, security invoker) exposes the derived `phase` using the `Asia/Jakarta` date.
- `scopes`: `id`, `slug`, `name_i18n`, `sort_order` (scope of work, e.g. concept, booth design, production, management; editable), plus join table `event_scopes` (`event_id`, `scope_id`).
- `media`: `id`, `event_id`, `kind` (`image` | `video`), `original_path`, `processed_path`, `thumbnail_path`, `status` (`pending` | `processing` | `ready` | `failed`), `error`, `width`, `height`, `duration_seconds`, `caption_i18n`, `sort_order`, `variants` (JSON list of `{width, path}` image outputs), `attempts`, `locked_at` (worker queue bookkeeping), `created_by`, `created_at`, `updated_at`. Processed files live under `<event_id>/<media_id>/` in the `media` bucket.
- `exhibitors`: `id`, `brand_name`, `logo_path`, `category`, `website_url`, `is_logo_approved`.
- `booths`: `id`, `event_id`, `code`, `label`, `area_sqm` (nullable), `status` (`available` | `reserved` | `sold`), `exhibitor_id` (nullable). Unique `(event_id, code)`. A booth with status `sold` requires `exhibitor_id` (check constraint). Public reads go through the `booths_public` view, which shows the brand only for sold booths and the logo only when approved.
- `registrations`: `id`, `intent` (`visitor` | `exhibitor` | `client`), `event_id` (nullable), `booth_code` (nullable), `exhibitor_id` (nullable, set on approval), `full_name`, `whatsapp`, `email`, `company`, `city`, `category`, `event_type_interest`, `approximate_date` (client intent), `message`, `status` (`new` | `contacted` | `approved` | `rejected` | `closed`), `internal_notes`, `locale`, `consent_at`, `consent_version`, `created_at`. The foreign key to `events` uses `ON DELETE SET NULL`, so deleting an event keeps its registrations.
- `site_settings`: key/value JSON for `stats`, `contact`, `socials`, `hero_fallback`, `watermark` (any display text inside uses the `*_i18n` shape). Edited by the developer (Supabase dashboard or seed data), not from the admin. `is_public` marks keys readable anonymously (`watermark` is not public).
- Phase 2: `clients` (logo, name, sort), `team_members`, `testimonials`.

### Row Level Security

Enable RLS on every table.

- **Anonymous read:** published events (via the public view), `ready` media of published events, booths and approved-logo exhibitors of published events, and public `site_settings` keys.
- **Staff** (authenticated with a `profiles` row): write access to events, media and their storage objects. Read/update on `registrations` is only needed if a registrations screen is added later. Use a `SECURITY DEFINER` helper such as `is_staff()` to avoid recursive policies on `profiles`.
- **`registrations`:** no anonymous access at all. Inserts happen only through the server (service role) after validation and Turnstile.
- Mirror these rules in Storage policies.

### Storage buckets

- `originals`: private, staff-only. Unwatermarked source files. Accepts JPG, PNG, WebP, MP4, MOV and WebM (HEIC is rejected: the prebuilt `sharp` cannot decode it).
- `media`: public read. Processed, watermarked outputs only.
- `models`: public read. GLB files and hero fallback assets.
- `brand-assets`: public read. Logos (exhibitor and client logos, watermark source).

---

## 8. Build phases

**Phase 1 (MVP, no 3D)**
- Project setup, Supabase schema, RLS, storage, auth.
- Multilingual setup: `next-intl`, `id`/`en`/`zh-CN` message files, translatable content fields, language switcher.
- Home page: splash/preloader, hero using the gradient fallback visual, events showcase, stats bar (values from `site_settings`), how it works, services, partners.
- Events list, event page template, and portfolio with filters.
- Registration (three intents) stored in the database, plain WhatsApp link, email shown for contacts outside Indonesia, and a staff notification (see section 9).
- Services, about, contact, privacy, partners, floating WhatsApp button. Client and partner logos and team are static content maintained in code.
- Admin: events CRUD and media CRUD with the watermark pipeline (see 6.7 and 6.8).
- Visual system: color tokens, glass components, reveal components and the page-intro system (6.12).
- Motion polish pass last (scroll effects, flow line, fireworks, address pointer): functionality first, effects after.
- SEO basics and performance pass, after the motion polish pass.

**Phase 2 (3D, built last)**
- Hero 3D scene for the featured event (Blender to GLB), with fallbacks.
- Booth explorer (3D, or 2D SVG first) with booth and brand data and statuses; 3D model upload field in the event form.
- Decide how booth and brand data is maintained (developer or a new admin screen).

**Phase 3 (optional; the owner asked on 2026-12-11 for it to be built)**
- Admin screens beyond events and media (settings, team, clients, registrations), only if the EO wants them.
- Downloadable exhibitor prospectus per event as gated lead capture (name, company, WhatsApp).
- Analytics.
- City landing pages for local SEO (Medan, Batam, Jakarta).

---

## 9. Open decisions and information needed from the EO

1. **Where staff see registrations.** The admin has no registrations screen. Assumed for Phase 1: every submission sends an email notification to EO staff (email service and recipient address to be decided), and the developer can read the `registrations` table in the Supabase dashboard. Confirm this, or add a registrations screen to the admin.
2. Brand assets: logo (vector or transparent PNG) and fonts. Colors follow the reference palette (6.12.1); exact values are item 18. (The name is Creative Concept Management.)
3. WhatsApp number(s), email address, social links, office address.
4. Watermark design (logo or text, position, opacity, scale) and who approves it.
5. Final form fields per intent, and data retention period. Privacy policy and consent text in all three languages, each reviewed by a qualified person.
6. Real numbers for the stats bar (maintained by the developer in `site_settings`).
7. Permission to show client and exhibitor logos, and event photos with identifiable people.
8. **Hero fallback visual**, needed at launch because the 3D scene comes last: the gradient visual (6.12.2) is the default. Optionally also a generic poster image, render or showreel, and a poster image per featured event.
9. Whether ongoing events stay eligible for the hero until `end_date` (assumed yes).
10. Domain, hosting accounts and budget.
11. Translations: static UI copy needs English and Chinese versions (who writes them, plus native review of the Chinese). Event-level text (title, description, captions) can be published in Indonesian only; the English and Chinese fields are optional, and visitors in those languages then see the fallback text. Decide whether staff fill them in, a translator does, or machine-translated drafts are reviewed.
12. Fallback order when a translation is missing (assumed: requested locale, then English, then Indonesian) and the default language on first visit (assumed: browser language, falling back to Indonesian).
13. Admin UI language (assumed: Indonesian only).
14. Video storage and delivery: deferred by the owner. Before video upload goes live, check Supabase plan limits (file size, storage, egress) and pick the provider; the storage layer must be swappable.
15. When the 3D phase starts: whether to build the reusable hall template first, and who maintains booth and brand data (developer or a new admin screen).
16. Real data for the Centre Point Education Expo 2023 and 2024 editions, the upcoming editions through 2027, and the other past events (city, venue, dates, photos, client, counts).
17. The list of booth providers and mall venues across Indonesian cities (supplied separately, not yet received) and how it appears on the site.
18. Exact palette values from `color-pallete.png` and https://www.expandmarketing.io, and which sections use gradients.
19. The real process steps for "How it works", replacing the placeholder steps.
20. Whether "view more" in Our Partners opens `/partners` (assumed) or expands in place.
21. Fireworks placement (assumed: registration confirmation, optional hero burst), and venue coordinates for each event.
22. ~~Location of the `intro_every_pages` folder~~ (resolved: project root, see 6.12.11). Still open: the tagline text shown during the transition for each page, in all three languages.
23. ~~Which reference site holds the "How it works / From first call to launch" section (6.12.7)~~ (resolved: https://torquestudio.es; vertical rows where the row crossing mid-screen is highlighted).
24. Assumptions made during Phase 1 (confirm or change):
    - URLs use `next-intl` `localePrefix: "as-needed"`: Indonesian has no prefix (`/events`), English and Chinese do (`/en/events`, `/zh-CN/events`).
    - Fonts: system font stacks for Latin and CJK until the EO's fonts arrive (item 2).
    - Turnstile uses Cloudflare's test keys locally; real keys are needed before launch.
    - Staff notification (item 1) posts JSON to an optional `STAFF_NOTIFY_WEBHOOK_URL` (e.g. an email or chat automation); nothing is sent when it is empty.
    - English copy "Plan an Event" for "Konsultasi Acara", and all other English and Chinese copy, are machine-written drafts pending review (`messages/REVIEW.md`).
    - Admin strings live in `messages/admin.id.json` (Indonesian only, item 13).
    - Media upload limits: images 25 MB, videos 500 MB (the `originals` bucket limit). Check the Supabase plan before video goes live (item 14).
    - The media worker polls `claim_next_media()` every 5 seconds (no database webhook) and fails a job after 3 attempts.
    - Watermark default: white text "Creative Concept Management", bottom-right, 50% opacity, 18% of the image width, until item 4 is answered.
    - Motion pass (6.12): the events showcase dial (6.12.6) is shown from the `md` breakpoint up and holds the 12 most recent events in chronological order; phones get the card lists with the photo reveal instead (the "simplify on mobile" rule).
    - The partners depth entrance (6.12.10) floats the partner logos themselves round the heading, since no other photos exist for that section; it is skipped while `partners` is empty.
    - The address pointer (6.12.9) is a stylised, seeded SVG street pattern with three generic access routes, not real geography; it appears only when the venue has coordinates.
    - Scroll reveals (6.12.4) are a generic fade-up tied to scroll progress: the ad.boutique and freeagency.ai references were not studied in detail.

Until answered, use clearly marked placeholders and make values configurable rather than hard-coding guesses.

---

## 10. Working agreements for Claude Code

1. Before each phase, restate the plan and list the files you will touch. Ask only when blocked by a missing decision from section 9.
2. Verify APIs against current official docs for Supabase, Next.js, React Three Fiber, sharp and FFmpeg. Check version compatibility before installing. Do not guess APIs.
3. Never expose the Supabase service-role/secret key to the client. Commit `.env.example`, never real secrets.
4. Schema changes go through migrations in `supabase/migrations`; keep generated types up to date.
5. Write checks proving RLS works: anonymous users cannot read `registrations` or `originals`, and cannot see unpublished events or non-`ready` media. Test staff vs anonymous access.
6. Mobile-first, and test with throttling. Report measured performance, not assumptions.
7. Keep changes small and verifiable. Run lint, typecheck and build before declaring a task done. Add Playwright coverage for the registration flow and the admin upload happy path.
8. Do not add features outside section 2 and section 8 (no blog, no ticketing, no extra 3D scenes).
9. When you make an assumption that is not in this file, state it and add it to section 9.
10. Never hard-code user-facing copy: every string exists in all three message files. Do not silently invent Chinese or English translations; flag them for review.
11. For each reference effect in 6.12, inspect the reference site first, state the mechanic in the plan, then implement with our own code and assets.
