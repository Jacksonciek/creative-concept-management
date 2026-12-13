import { getLocale, getTranslations } from "next-intl/server";
import { cities, events } from "@/content/events";
import { site } from "@/content/site";
import { ScrollWords } from "@/components/motion/scroll-words";
import { SectionHeading } from "@/components/ui/section-heading";

/** Counts are computed from the event list, so they never claim more than the record shows. */
function trackRecord() {
  const venues = new Set(events.filter((e) => e.venue).map((e) => e.venue));
  const editions = events.filter((e) => e.slug.startsWith("centre-point-education-expo-")).length;
  const usedCities = new Set(events.map((e) => e.city).filter(Boolean));
  return { events: events.length, venues: venues.size, cities: usedCities.size || cities.length, editions };
}

/** Intro statement that lights up word by word, then the numbers (ref. ad.boutique). */
export async function Statement() {
  const [t, n, locale] = await Promise.all([getTranslations("Statement"), getTranslations("Numbers"), getLocale()]);
  const record = trackRecord();
  const stats = [
    { value: String(site.foundingYear), label: n("since"), lead: true },
    { value: `${record.events}`, label: n("events") },
    { value: `${record.venues}`, label: n("venues") },
    { value: `${record.cities}`, label: n("cities") },
  ];

  return (
    <section aria-label={n("title")} className="relative mx-auto max-w-[90rem] px-6 py-28 sm:py-40">
      <ScrollWords text={t("text")} lang={locale} className="display max-w-5xl text-[clamp(1.9rem,4.4vw,3.6rem)] !font-bold !leading-[1.12] text-text-strong" />

      <div className="mt-28 grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:items-end">
        <SectionHeading title={n("title")} accent={n("accent")} />
        <dl className="grid grid-cols-2 gap-x-8 gap-y-10">
          {stats.map((s, i) => (
            <div key={s.label} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }} className="border-t border-border pt-5">
              <dt className="sr-only">{s.label}</dt>
              <dd className="display text-[clamp(3.2rem,7vw,5.5rem)] font-light tabular-nums text-text-strong">
                {s.lead ? <span className="accent-serif text-gradient">{s.value}</span> : s.value}
              </dd>
              <p aria-hidden className="mt-2 text-sm text-muted">
                {s.label}
              </p>
              <div aria-hidden className="mt-4 flex gap-1.5">
                {Array.from({ length: 8 }, (_, k) => (
                  <span key={k} className={`size-1.5 rounded-full ${k <= i * 2 + 1 ? "bg-accent" : "bg-ink/15"}`} />
                ))}
              </div>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-10 text-sm text-muted">
        {record.editions} {n("editions")}
      </p>
    </section>
  );
}
