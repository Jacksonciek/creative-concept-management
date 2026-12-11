# Creative Concept Management — website

Next.js 16 site for the event organizer Creative Concept Management (CCM). Scope and decisions live in `CLAUDE.md`; status and open items in `PROGRESS.md`.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` (Playwright).

## Where content lives

| What | File |
|---|---|
| Events (flagship expos, mall booths, private/B2B events) | `src/content/events.ts` |
| Booth floor plan and booth status for the upcoming event | `src/content/booths.ts` |
| Contact details, office location | `src/content/site.ts` |
| All copy, in Indonesian / English / Simplified Chinese | `messages/*.json` (review notes: `messages/REVIEW.md`) |
| Event photos and videos | Supabase Storage, public bucket `event-media`, folder `<event-slug>/` |

Photos are uploaded by the owner straight into `event-media/<event-slug>/` (already watermarked). There is no admin and no login. Booth registrations are emailed to the EO through Resend and are not stored.
