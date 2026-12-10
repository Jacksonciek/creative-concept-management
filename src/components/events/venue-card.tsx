import { getLocale, getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import type { PublicEvent } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { EventDates } from "./event-dates";
import { VenueMap } from "./venue-map";

/**
 * Address card (CLAUDE.md 6.12.9). No embedded map: with venue coordinates it opens with the
 * animated address pointer (VenueMap); without them it is the address card only.
 */
export async function VenueCard({ event }: { event: PublicEvent }) {
  const [t, locale] = await Promise.all([getTranslations("Events"), getLocale() as Promise<AppLocale>]);
  return (
    <aside className="glass h-fit overflow-hidden rounded-2xl p-6" data-venue-card data-has-coordinates={event.venue_lat !== null || undefined}>
      {event.venue_lat !== null && event.venue_lng !== null && <VenueMap lat={event.venue_lat} lng={event.venue_lng} />}
      <dl className="space-y-4 text-sm">
        <div>
          <dt className="text-muted">{t("date")}</dt>
          <dd className="mt-1 text-text-strong">
            <EventDates start={event.start_date} end={event.end_date} />
          </dd>
        </div>
        <div>
          <dt className="text-muted">{t("venue")}</dt>
          <dd className="mt-1 text-text-strong">
            {event.venue_name}
            {event.venue_address && <span className="block text-muted">{event.venue_address}</span>}
            {event.city && <span className="block text-muted">{localize(event.city.name_i18n, locale)}</span>}
          </dd>
        </div>
      </dl>
      {event.map_url && (
        <a
          href={event.map_url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-white/5"
        >
          {t("openMap")}
        </a>
      )}
    </aside>
  );
}
