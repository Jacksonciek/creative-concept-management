import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { PublicEvent } from "@/lib/data/public";
import { EVENT_DATE_FORMAT, eventDate } from "@/lib/format";
import { localize } from "@/lib/i18n-text";
import { EventCard } from "@/components/events/event-card";
import { Container, SectionHeading } from "@/components/sections/section-heading";
import { EventsDial, type DialEvent } from "./events-dial";

const DIAL_MAX = 12;

/**
 * Events showcase (CLAUDE.md 6.12.6): events the EO has run and will run, plus mall booths.
 * Desktop: the scroll dial (EventsDial). Small screens: cards with the photo reveal, the
 * "simplify on mobile" rule of 6.12. Both are server-rendered links.
 */
export async function EventsShowcase({ events }: { events: PublicEvent[] }) {
  const [t, tPhase, locale, format] = await Promise.all([
    getTranslations("Showcase"),
    getTranslations("Phase"),
    getLocale() as Promise<AppLocale>,
    getFormatter(),
  ]);
  const upcoming = events.filter((e) => e.phase !== "past");
  const past = events.filter((e) => e.phase === "past").reverse();

  // Chronological round the dial: delivered events first, then what is coming.
  const dialEvents: DialEvent[] = events.slice(-DIAL_MAX).map((e) => {
    const city = e.city ? localize(e.city.name_i18n, locale) : null;
    const title = localize(e.title_i18n, locale);
    const dates =
      e.start_date === e.end_date
        ? format.dateTime(eventDate(e.start_date), EVENT_DATE_FORMAT)
        : format.dateTimeRange(eventDate(e.start_date), eventDate(e.end_date), EVENT_DATE_FORMAT);
    return {
      id: e.id,
      href: `/events/${e.slug}`,
      title,
      label: [e.start_date.slice(0, 4), city].filter(Boolean).join(" · "),
      meta: [dates, city].filter(Boolean).join(" · "),
      phaseLabel: tPhase(e.phase),
      cover: e.cover?.kind === "image" ? { url: e.cover.url, alt: localize(e.cover.caption, locale) || title } : null,
    };
  });

  return (
    <section aria-labelledby="showcase-title" className="py-24">
      <Container>
        <SectionHeading id="showcase-title" eyebrow={t("eyebrow")} title={t("title")} />
        {events.length === 0 && <p className="mt-10 text-muted">{t("empty")}</p>}
      </Container>

      {dialEvents.length > 0 && (
        <div className="mt-12 hidden md:block">
          <EventsDial events={dialEvents} heading={t("title")} />
          <Container className="mt-8 flex gap-6">
            <Link href="/events" className="text-sm text-accent hover:underline">
              {t("viewEvents")}
            </Link>
            <Link href="/portfolio" className="text-sm text-accent hover:underline">
              {t("viewPortfolio")}
            </Link>
          </Container>
        </div>
      )}

      <Container className="md:hidden">
        {upcoming.length > 0 && (
          <div className="mt-12">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-xl font-semibold text-text-strong">{t("upcoming")}</h3>
              <Link href="/events" className="text-sm text-accent hover:underline">
                {t("viewEvents")}
              </Link>
            </div>
            <ul className="mt-6 grid gap-6">
              {upcoming.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {past.length > 0 && (
          <div className="mt-16">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-xl font-semibold text-text-strong">{t("past")}</h3>
              <Link href="/portfolio" className="text-sm text-accent hover:underline">
                {t("viewPortfolio")}
              </Link>
            </div>
            <ul className="mt-6 grid gap-6">
              {past.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <EventCard event={e} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>

      <Container>
        <div data-reveal="up" className="mt-16 rounded-2xl border border-border p-8" style={{ backgroundImage: "var(--gradient-section)" }}>
          <h3 className="text-xl font-semibold text-text-strong">{t("boothsTitle")}</h3>
          <p className="mt-2 max-w-2xl text-muted">{t("boothsBody")}</p>
        </div>
      </Container>
    </section>
  );
}
