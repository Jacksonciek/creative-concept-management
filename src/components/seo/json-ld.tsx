import { getLocale } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getSiteSettings, type PublicEvent } from "@/lib/data/public";
import { publicEnv } from "@/lib/env";
import { localize } from "@/lib/i18n-text";

function JsonLd({ data }: { data: object }) {
  // Escape "<" so content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export async function OrganizationJsonLd() {
  const { contact, socials } = await getSiteSettings();
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "Creative Concept Management",
        url: publicEnv.siteUrl,
        email: contact.email,
        sameAs: Object.values(socials).filter(Boolean),
      }}
    />
  );
}

/** Only for real upcoming/ongoing events (CLAUDE.md 6.9). */
export async function EventJsonLd({ event, url }: { event: PublicEvent; url: string }) {
  if (event.phase === "past") return null;
  const locale = (await getLocale()) as AppLocale;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Event",
        name: localize(event.title_i18n, locale),
        description: localize(event.summary_i18n, locale) || undefined,
        startDate: event.start_date,
        endDate: event.end_date,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url,
        image: event.cover ? [event.cover.url] : undefined,
        location: {
          "@type": "Place",
          name: event.venue_name ?? undefined,
          address: event.venue_address ?? localize(event.city?.name_i18n, locale),
        },
        organizer: { "@type": "Organization", name: "Creative Concept Management", url: publicEnv.siteUrl },
      }}
    />
  );
}
