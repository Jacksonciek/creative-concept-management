import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { events } from "@/content/events";
import { formatEventDates } from "@/lib/events/format";
import { alternatesFor } from "@/lib/seo";
import { BoothPhotos } from "@/components/home/booth-photos";
import { Brands } from "@/components/home/brands";
import { BrandIntro } from "@/components/home/brand-intro";
import { EventsArc } from "@/components/home/events-arc";
import { MedanMap } from "@/components/home/medan-map";
import { Process } from "@/components/home/process";
import { Statement } from "@/components/home/statement";
import { TrackRecord } from "@/components/home/track-record";
import { WhatWeDo } from "@/components/home/what-we-do";
import { LineField } from "@/components/motion/line-field";
import { Dawn } from "@/components/ui/dawn";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await alternatesFor("/") };
}

/**
 * Landing page, top to bottom (owner list of 2026-12-15, list-terakhir.txt): corridor and
 * upcoming event, dawn to white, who CCM is, fireworks and track record, top events, mall booths,
 * services, process, why brands return with the partner logos, and the map to the office.
 * The light strands (owner point 3) run on the white parts only: they merge into each dark band
 * and come out of it again (bands marked data-line-in / data-line-out), and end by drawing the "Why brands come back" heading.
 */
export default async function HomePage() {
  const [common, locale] = await Promise.all([getTranslations("Common"), getLocale()]);
  const next = events.find((e) => e.featured)!;

  return (
    <>
      <LineField tone="light" />
      <BrandIntro
        wall={events.slice(0, 16).map((e) => ({ title: e.title, tag: String(e.year) }))}
        upcoming={{
          href: `/events/${next.slug}`,
          name: next.title.replace(/ \d{4}$/, ""),
          edition: String(next.year),
          venue: next.venue,
          dates: formatEventDates(next, locale) ?? common("datesTbc"),
          startDate: next.startDate,
        }}
      />
      <Dawn lines />
      <Statement />
      <TrackRecord />
      <EventsArc />
      {/* One dark band for both parts, so no seam can open between them while scrolling. */}
      <div data-dark data-line-in data-line-out className="band-dark theme-dark relative">
        <BoothPhotos />
        <WhatWeDo />
      </div>
      <Process />
      <Brands />
      <MedanMap />
    </>
  );
}
