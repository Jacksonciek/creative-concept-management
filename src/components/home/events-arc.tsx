import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { compareNewestFirst } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { Cover } from "@/components/events/cover";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { SectionHeading } from "@/components/ui/section-heading";

/**
 * The top events (owner point 11, frames event/, ref. thelonelypixel.co.uk): the text stays on
 * the left while the event cards travel up along a thin arc on the right; the one in the middle
 * is sharp, the others turn away and blur. On phones the cards are a plain swipe row.
 */
export async function EventsArc() {
  const [t, cat, city, locale] = await Promise.all([getTranslations("Flagship"), getTranslations("Category"), getTranslations("City"), getLocale()]);
  const top = events.filter((e) => e.highlight && !e.featured).sort(compareNewestFirst).slice(0, 6);

  return (
    <ScrollScene
      screens={1 + top.length * 0.55}
      aria-labelledby="flagship-title"
      className="scene-lg"
      innerClassName="arc mx-auto flex max-w-[90rem] flex-col justify-center px-6 max-lg:py-24 lg:overflow-visible"
      data-count={top.length}
    >
      <div className="relative z-10 lg:w-[38%]">
        <SectionHeading id="flagship-title" title={t("title")} accent={t("accent")} />
        <p data-reveal="up" className="mt-6 max-w-md text-lg leading-relaxed text-muted">
          {t("body")}
        </p>
        <Link href="/events" className="btn btn-primary mt-8">
          {t("viewAll")}
        </Link>
      </div>
      <span aria-hidden className="arc-line" />
      <ol className="arc-cards" style={{ ["--n" as string]: top.length }}>
        {top.map((e, i) => (
          <li key={e.slug} className="arc-card" style={{ ["--i" as string]: i }}>
            <Link href={`/events/${e.slug}`} className="group block">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[1.75rem] shadow-[0_30px_80px_-30px_rgb(0_60_160/0.5)]">
                <Cover event={e} sizes="(min-width: 1024px) 45vw, 80vw" />
              </div>
              <h3 className="mt-4 text-xl font-bold tracking-tight text-text-strong group-hover:text-accent sm:text-2xl">{e.title}</h3>
              <p className="mt-1 text-sm text-muted">
                {[cat(e.category), e.city && city(e.city), formatEventDates(e, locale) ?? String(e.year)].filter(Boolean).join(", ")}
              </p>
            </Link>
          </li>
        ))}
      </ol>
    </ScrollScene>
  );
}
