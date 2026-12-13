import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { events, getEvent, type CcmEvent } from "@/content/events";
import { getFloorPlan } from "@/content/booths";
import { site } from "@/content/site";
import { publicEnv } from "@/lib/env";
import { alternatesFor } from "@/lib/seo";
import { whatsAppLink } from "@/lib/whatsapp";
import { getEventMedia } from "@/lib/media";
import { eventPhase, compareNewestFirst } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { getToday } from "@/lib/events/today";
import { EventJsonLd } from "@/components/seo/json-ld";
import { PhaseBadge } from "@/components/events/phase-badge";
import { MasonryGallery } from "@/components/events/masonry-gallery";
import { BoothPlanner } from "@/components/events/booth-planner";
import { EventCard } from "@/components/events/event-card";
import { SectionHeading } from "@/components/ui/section-heading";

export function generateStaticParams() {
  return events.map((e) => ({ slug: e.slug }));
}

/** Text describing an event: its long copy when written, otherwise a sentence built from its data. */
async function describe(event: CcmEvent) {
  const [copy, t, city] = await Promise.all([getTranslations("EventCopy"), getTranslations("Event.description"), getTranslations("City")]);
  if (event.hasCopy) return { summary: copy(`${event.slug}.summary`), body: copy(`${event.slug}.body`) };
  const cityName = event.city ? city(event.city) : "none";
  const body =
    event.kind === "managed"
      ? t("managed", { title: event.title, subtitle: event.subtitle ?? "none" })
      : event.category === "boothBuild"
        ? t("boothBuild", { title: event.title })
        : t("booth", { subtitle: event.subtitle ?? "", venue: event.venue ?? event.title, city: cityName });
  return { summary: body, body };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) return {};
  const { summary } = await describe(event);
  const title = event.subtitle && event.kind !== "managed" ? `${event.title} · ${event.subtitle}` : event.title;
  return { title, description: summary, alternates: await alternatesFor(`/events/${slug}`) };
}

// The slug is URL data: keep it behind a boundary so client navigations show the shell at once.
export default function EventPage({ params }: PageProps<"/[locale]/events/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <EventContent params={params} />
    </Suspense>
  );
}

async function EventContent({ params }: { params: PageProps<"/[locale]/events/[slug]">["params"] }) {
  const { slug } = await params;
  const event = getEvent(slug);
  if (!event) notFound();

  const [t, booking, common, cat, city, locale, today, media, text] = await Promise.all([
    getTranslations("Event"),
    getTranslations("Event.booking"),
    getTranslations("Common"),
    getTranslations("Category"),
    getTranslations("City"),
    getLocale() as Promise<AppLocale>,
    getToday(),
    getEventMedia(slug),
    describe(event),
  ]);
  const phase = eventPhase(event, today);
  const dates = formatEventDates(event, locale, "long") ?? (event.tbc ? common("datesTbc") : String(event.year));
  const plan = event.registrationOpen && phase !== "past" ? getFloorPlan(slug) : undefined;
  const related = events
    .filter((e) => e.slug !== slug && e.kind === event.kind)
    .sort(compareNewestFirst)
    .slice(0, 3);
  const url = publicEnv.siteUrl + getPathname({ locale, href: `/events/${slug}` });

  const facts = [
    { label: t("type"), value: cat(event.category) },
    { label: t("date"), value: dates },
    event.venue && { label: t("venue"), value: event.venue },
    event.city && { label: t("city"), value: city(event.city) },
  ].filter(Boolean) as { label: string; value: string }[];

  return (
    <article>
      <EventJsonLd event={event} url={url} description={text.summary} />

      <header className="relative overflow-hidden pb-14 pt-36 sm:pt-44">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] bg-[radial-gradient(60%_60%_at_50%_0%,rgb(0_92_255/0.35),transparent_70%)]" />
        <div aria-hidden className="grain absolute inset-0" />
        <div className="relative mx-auto max-w-[90rem] px-6">
          <Link href="/events" className="text-sm text-muted transition-colors hover:text-text-strong">
            ← {t("back")}
          </Link>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PhaseBadge phase={phase} />
            <span className="text-sm text-muted">{cat(event.category)}</span>
          </div>
          <h1 data-reveal="lines" className="display mt-5 max-w-4xl text-5xl text-text-strong sm:text-7xl">
            <span className="line-mask">
              <span>{event.title}</span>
            </span>
          </h1>
          {event.subtitle && <p className="accent-serif text-gradient mt-3 text-3xl sm:text-4xl">{event.subtitle}</p>}
          <dl data-reveal="up" className="mt-10 grid gap-px overflow-hidden rounded-[1.75rem] border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="bg-canvas/90 p-5">
                <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{f.label}</dt>
                <dd className="mt-2 font-medium text-text-strong">{f.value}</dd>
              </div>
            ))}
          </dl>
          {plan && (
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#booking" className="btn btn-accent">
                {booking("choose")}
              </a>
              <a href={whatsAppLink(site.contact.whatsapp)} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </div>
          )}
        </div>
      </header>

      <section aria-labelledby="about-heading" className="mx-auto max-w-[90rem] px-6 py-16">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 id="about-heading" data-reveal="up" className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {t("about")}
          </h2>
          <div data-reveal="up" className="space-y-5 text-lg leading-relaxed text-text sm:text-xl">
            {text.body !== text.summary && <p className="text-2xl font-semibold leading-snug text-text-strong sm:text-3xl">{text.summary}</p>}
            <p>{text.body}</p>
            {event.tbc && <p className="text-sm text-muted">{common("detailsTbc")}</p>}
          </div>
        </div>
      </section>

      <MasonryGallery media={media} title={event.title} />

      {plan && (
        <section id="booking" aria-labelledby="booking-heading" className="scroll-mt-28 mx-auto max-w-[90rem] px-6 py-20">
          <SectionHeading id="booking-heading" eyebrow={booking("eyebrow")} title={booking("title")} accent={booking("accent")} />
          <p data-reveal="up" className="mb-10 mt-6 max-w-2xl text-lg text-muted">
            {booking("lead")}
          </p>
          <BoothPlanner plan={plan} eventSlug={slug} eventTitle={event.title} whatsappUrl={whatsAppLink(site.contact.whatsapp)} />
        </section>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mx-auto max-w-[90rem] px-6 py-20">
          <h2 id="related-heading" className="display text-3xl text-text-strong sm:text-4xl">
            {t("related")}
          </h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((e, i) => (
              <EventCard key={e.slug} event={e} index={i} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
