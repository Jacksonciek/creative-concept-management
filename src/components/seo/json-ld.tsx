import { getTranslations } from "next-intl/server";
import type { CcmEvent } from "@/content/events";
import { site } from "@/content/site";
import { publicEnv } from "@/lib/env";
import { eventPhase } from "@/lib/events/phase";
import { getToday } from "@/lib/events/today";

function JsonLd({ data }: { data: object }) {
  // Escape "<" so content can never close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

/** Organization + local business facts for search engines (CLAUDE.md 6.9). */
export async function OrganizationJsonLd() {
  const t = await getTranslations("Metadata");
  const sameAs = Object.values(site.socials).filter(Boolean);
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": `${publicEnv.siteUrl}/#organization`,
        name: site.name,
        alternateName: site.shortName,
        description: t("description"),
        url: publicEnv.siteUrl,
        logo: `${publicEnv.siteUrl}/brand/ccm-logo-black.webp`,
        foundingDate: String(site.foundingYear),
        email: site.contact.email,
        areaServed: ["Medan", "Batam", "Jakarta", "Tangerang"].map((name) => ({ "@type": "City", name })),
        address: {
          "@type": "PostalAddress",
          addressLocality: site.office.city,
          addressRegion: site.office.region,
          addressCountry: site.office.country,
        },
        location: {
          "@type": "Place",
          geo: { "@type": "GeoCoordinates", latitude: site.office.lat, longitude: site.office.lng },
          hasMap: site.office.mapsUrl,
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: `+${site.contact.whatsapp}`,
          availableLanguage: ["Indonesian", "English", "Chinese"],
        },
        sameAs: sameAs.length ? sameAs : undefined,
      }}
    />
  );
}

/** Only for upcoming/ongoing events with confirmed dates (CLAUDE.md 6.9). */
export async function EventJsonLd({ event, url, description }: { event: CcmEvent; url: string; description: string }) {
  if (!event.startDate || eventPhase(event, await getToday()) === "past") return null;
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "Event",
        name: event.title,
        description,
        startDate: event.startDate,
        endDate: event.endDate ?? event.startDate,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        url,
        location: { "@type": "Place", name: event.venue, address: event.venue },
        organizer: { "@id": `${publicEnv.siteUrl}/#organization` },
      }}
    />
  );
}
