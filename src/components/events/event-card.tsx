import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { PublicEvent } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { EventDates } from "./event-dates";
import { PhaseBadge } from "./phase-badge";
import { RevealImage } from "@/components/motion/reveal-image";

export async function EventCard({ event, priority = false }: { event: PublicEvent; priority?: boolean }) {
  const locale = (await getLocale()) as AppLocale;
  const title = localize(event.title_i18n, locale);
  const cover = event.cover;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="relative aspect-[4/3] overflow-hidden" style={{ backgroundImage: "var(--gradient-section-alt)" }}>
        {cover && cover.kind === "image" && (
          <RevealImage
            frameClassName="absolute inset-0"
            src={cover.url}
            alt={localize(cover.caption, locale) || title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <div className="absolute left-3 top-3">
          <PhaseBadge phase={event.phase} />
        </div>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-semibold text-text-strong">
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted">
          <EventDates start={event.start_date} end={event.end_date} />
          {event.city && <> · {localize(event.city.name_i18n, locale)}</>}
        </p>
      </div>
    </article>
  );
}
