import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { compareNewestFirst } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { SectionHeading } from "@/components/ui/section-heading";

const SHOWN = 8;

/**
 * Mall booth track record (owner point 5): a marquee of venues, then the latest activations as
 * rows (venue, city, dates). The rest is one click away on /events?kind=booth.
 */
export async function Activations() {
  const [t, city, locale] = await Promise.all([getTranslations("Activations"), getTranslations("City"), getLocale()]);
  const booths = events.filter((e) => e.kind === "booth" && e.startDate).sort(compareNewestFirst);
  const venues = [...new Set(events.filter((e) => e.kind === "booth" && e.venue).map((e) => e.venue!))];
  const allBooths = events.filter((e) => e.kind === "booth").length;

  return (
    <section aria-labelledby="activations-title" className="theme-blue band-blue py-24">
      <div className="mx-auto max-w-[90rem] px-6">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <SectionHeading id="activations-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
          <p data-reveal="up" className="max-w-sm text-muted">
            {t("body")}
          </p>
        </div>
      </div>

      <div className="marquee mt-14 overflow-hidden border-y border-border py-6" data-direction="left">
        <div className="marquee-track flex w-max gap-10 pr-10">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 ? true : undefined} className="flex shrink-0 gap-10">
              {venues.map((v) => (
                <li key={v} className="flex items-center gap-10 whitespace-nowrap text-2xl font-semibold text-text-strong/80 sm:text-4xl">
                  {v}
                  <span aria-hidden className="text-accent">✦</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[90rem] px-6">
        <ul className="mt-10 divide-y divide-border">
          {booths.slice(0, SHOWN).map((e, i) => (
            <li key={e.slug} data-reveal="up" style={{ ["--reveal-delay" as string]: `${(i % 4) * 60}ms` }}>
              <Link
                href={`/events/${e.slug}`}
                className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-2xl px-3 py-5 transition-colors hover:bg-surface sm:grid-cols-[2fr_1fr_1.2fr_auto]"
              >
                <span className="text-lg font-semibold text-text-strong sm:text-xl">
                  {e.title}
                  {e.subtitle && <span className="accent-serif ml-2 text-accent">{e.subtitle}</span>}
                </span>
                <span className="order-3 text-sm text-muted sm:order-none">{e.city ? city(e.city) : ""}</span>
                <span className="order-4 text-sm tabular-nums text-muted sm:order-none">{formatEventDates(e, locale)}</span>
                <span aria-hidden className="text-accent transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted">{t("more", { count: allBooths - SHOWN })}</p>
          <Link href="/events?kind=booth" className="btn btn-ghost glass">
            {t("viewAll")} <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
