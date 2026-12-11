import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { CcmEvent } from "@/content/events";
import { eventPhase } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { getToday } from "@/lib/events/today";
import { getEventMedia } from "@/lib/media";
import { PhaseBadge } from "./phase-badge";

/** Card for a flagship event: cover (first uploaded photo, or a placeholder tile), meta, title. */
export async function EventCard({ event, index = 0, sizes = "(min-width: 1024px) 33vw, 100vw" }: { event: CcmEvent; index?: number; sizes?: string }) {
  const [locale, t, common, cat, city, media, today] = await Promise.all([
    getLocale(),
    getTranslations("EventCopy"),
    getTranslations("Common"),
    getTranslations("Category"),
    getTranslations("City"),
    getEventMedia(event.slug),
    getToday(),
  ]);
  const cover = media.find((m) => m.kind === "image");
  const dates = formatEventDates(event, locale) ?? (event.tbc ? common("datesTbc") : String(event.year));
  const phase = eventPhase(event, today);

  return (
    <article data-reveal="up" style={{ ["--reveal-delay" as string]: `${(index % 3) * 80}ms` }} className="group relative">
      <div data-reveal="photo" className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem]">
        {cover ? (
          <Image src={cover.url} alt={event.title} fill sizes={sizes} className="reveal-photo-img object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="reveal-photo-img placeholder-tile absolute inset-0 flex items-end p-6">
            <span aria-hidden className="display text-6xl text-ink/10">{event.year}</span>
          </div>
        )}
        <div className="absolute left-4 top-4 flex gap-2">
          <PhaseBadge phase={phase} />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium uppercase tracking-[0.16em] text-muted">
        <span>{cat(event.category)}</span>
        <span aria-hidden>·</span>
        <span>{dates}</span>
        {event.city && (
          <>
            <span aria-hidden>·</span>
            <span>{city(event.city)}</span>
          </>
        )}
      </div>
      <h3 className="mt-2 text-2xl font-bold tracking-tight text-text-strong">
        <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0 after:rounded-[1.75rem]">
          {event.title}
        </Link>
      </h3>
      {event.hasCopy && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{t(`${event.slug}.summary`)}</p>}
    </article>
  );
}
