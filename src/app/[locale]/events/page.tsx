import type { Metadata } from "next";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { cities, events } from "@/content/events";
import { compareNewestFirst, eventPhase } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { getToday } from "@/lib/events/today";
import { alternatesFor } from "@/lib/seo";
import { EventCard } from "@/components/events/event-card";
import { EventsBrowser, type EventRow } from "@/components/events/events-browser";
import { PageHero } from "@/components/ui/page-hero";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("events"), description: t("eventsDescription"), alternates: await alternatesFor("/events") };
}

export default async function EventsPage() {
  const [t, kind, cat, city, phaseT, common, locale, today] = await Promise.all([
    getTranslations("EventsPage"),
    getTranslations("Kind"),
    getTranslations("Category"),
    getTranslations("City"),
    getTranslations("Phase"),
    getTranslations("Common"),
    getLocale(),
    getToday(),
  ]);
  const sorted = [...events].sort(compareNewestFirst);
  const upcoming = sorted.filter((e) => eventPhase(e, today) !== "past");
  const rows: EventRow[] = sorted.map((e) => {
    const phase = eventPhase(e, today);
    return {
      slug: e.slug,
      title: e.title,
      subtitle: e.subtitle,
      kind: e.kind,
      kindLabel: kind(e.kind),
      categoryLabel: cat(e.category),
      city: e.city,
      cityLabel: e.city ? city(e.city) : undefined,
      year: e.year,
      dates: formatEventDates(e, locale) ?? (e.tbc ? common("datesTbc") : String(e.year)),
      phase,
      phaseLabel: phaseT(phase),
    };
  });

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} lead={t("lead")} />
      {upcoming.length > 0 && (
        <section aria-labelledby="upcoming-title" className="mx-auto max-w-[90rem] px-6 pb-16">
          <h2 id="upcoming-title" className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
            {t("upcoming")}
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {upcoming.map((e, i) => (
              <EventCard key={e.slug} event={e} index={i} sizes="(min-width: 768px) 50vw, 100vw" />
            ))}
          </div>
        </section>
      )}
      <section className="mx-auto max-w-[90rem] px-6 pb-8">
        <Suspense>
          <EventsBrowser rows={rows} cities={cities.map((c) => ({ key: c, label: city(c) }))} />
        </Suspense>
      </section>
    </>
  );
}
