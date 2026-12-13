import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { compareNewestFirst } from "@/lib/events/phase";
import { EventCard } from "@/components/events/event-card";
import { SectionHeading } from "@/components/ui/section-heading";

/** Top events on the landing page (owner point 5): highlights only, "view more" to /events. */
export async function Flagship() {
  const t = await getTranslations("Flagship");
  const top = events.filter((e) => e.highlight && !e.featured).sort(compareNewestFirst).slice(0, 6);

  return (
    <section aria-labelledby="flagship-title" className="mx-auto max-w-[90rem] px-6 py-24">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <SectionHeading id="flagship-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
        <p data-reveal="up" className="max-w-sm text-muted">
          {t("body")}
        </p>
      </div>
      <div className="mt-14 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((e, i) => (
          <EventCard key={e.slug} event={e} index={i} />
        ))}
      </div>
      <div className="mt-14 flex justify-center">
        <Link href="/events?kind=expo" className="btn btn-ghost glass">
          {t("viewAll")} <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
