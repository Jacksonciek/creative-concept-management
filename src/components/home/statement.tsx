import { getLocale, getTranslations } from "next-intl/server";
import { site } from "@/content/site";
import { trackRecord } from "@/lib/events/record";
import { ScrollWords } from "@/components/motion/scroll-words";
import { SectionHeading } from "@/components/ui/section-heading";

/** Who CCM is, in one paragraph that lights up word by word (ref. ad.boutique). */
export async function Statement() {
  const [t, n, locale] = await Promise.all([getTranslations("Statement"), getTranslations("Numbers"), getLocale()]);
  return (
    <section aria-label={n("title")} className="relative mx-auto max-w-[90rem] px-6 pb-40 pt-10">
      <ScrollWords text={t("text")} lang={locale} className="display max-w-6xl text-[clamp(1.9rem,4.2vw,4rem)] !font-bold !leading-[1.1] text-text-strong" />
    </section>
  );
}

/** The four figures of the track record. */
export async function recordStats() {
  const n = await getTranslations("Numbers");
  const record = trackRecord();
  return [
    { value: String(site.foundingYear), label: n("since") },
    { value: String(record.events), label: n("events") },
    { value: String(record.venues), label: n("venues") },
    { value: String(record.cities), label: n("cities") },
  ];
}

/** The track record as a plain grid (about page; the home page has track-record.tsx). */
export async function Numbers() {
  const [n, stats] = await Promise.all([getTranslations("Numbers"), recordStats()]);
  return (
    <section aria-label={n("title")} className="mx-auto grid max-w-[90rem] gap-12 px-6 pb-24 lg:grid-cols-[1fr_1.6fr] lg:items-end">
      <SectionHeading title={n("title")} accent={n("accent")} />
      <dl className="grid grid-cols-2 gap-x-8 gap-y-10">
        {stats.map((s, i) => (
          <div key={s.label} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }} className="flex flex-col-reverse border-t border-border pt-5">
            <dt className="mt-2 text-sm text-muted">{s.label}</dt>
            <dd className="display text-[clamp(2.8rem,6vw,5rem)] tabular-nums text-text-strong">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
