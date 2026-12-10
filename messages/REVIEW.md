# Translation review status

Per CLAUDE.md 6.11 and 10.10, no English or Chinese copy is final until reviewed.

| File | Status | Reviewer needed |
|---|---|---|
| `id.json` | Draft written by Claude. The EO should confirm tone and wording. | EO |
| `en.json` | **Machine-written draft.** | English reviewer |
| `zh-CN.json` | **Machine-written draft (Simplified Chinese).** | Native Simplified Chinese speaker |

Content that is a placeholder regardless of language (marked `[PLACEHOLDER]` or `[DRAFT]` in the text):
- How it works steps (CLAUDE.md 9.19), Services copy, About story and team.
- Privacy policy and consent wording (9.5): needs review by a qualified person in all three languages.
- Intro taglines currently repeat the page name (9.22).
- "Konsultasi Acara" in English is translated as "Plan an Event" (not a literal translation): confirm.

The seed data in `supabase/seed.sql` also contains machine-written English and Chinese names for cities, event types and scopes.
