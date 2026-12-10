import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Link, getPathname } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getEventBySlug, getPublishedEvents } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { alternatesFor } from "@/lib/seo";
import { publicEnv } from "@/lib/env";
import { EventDates } from "@/components/events/event-dates";
import { PhaseBadge } from "@/components/events/phase-badge";
import { VenueCard } from "@/components/events/venue-card";
import { BoothList } from "@/components/events/booth-list";
import { NumberedSteps } from "@/components/sections/numbered-steps";
import { RevealImage } from "@/components/motion/reveal-image";
import { Container } from "@/components/sections/section-heading";
import { EventJsonLd } from "@/components/seo/json-ld";

const PLACEHOLDER = "__placeholder__";

export async function generateStaticParams() {
  const events = await getPublishedEvents();
  // Cache Components needs at least one param; the placeholder renders not-found.
  return events.length ? events.map((e) => ({ slug: e.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = slug === PLACEHOLDER ? null : await getEventBySlug(slug);
  if (!data) return {};
  const locale = (await getLocale()) as AppLocale;
  const { event } = data;
  return {
    title: localize(event.title_i18n, locale),
    description: localize(event.summary_i18n, locale) || undefined,
    alternates: await alternatesFor(`/events/${slug}`),
    openGraph: { images: event.cover ? [event.cover.url] : undefined },
  };
}

export default async function EventPage({ params }: PageProps<"/[locale]/events/[slug]">) {
  const { slug } = await params;
  if (slug === PLACEHOLDER) notFound();
  const data = await getEventBySlug(slug);
  if (!data) notFound();

  const [t, locale] = await Promise.all([getTranslations("Events"), getLocale() as Promise<AppLocale>]);
  const { event, media, scopes, booths } = data;
  const title = localize(event.title_i18n, locale);
  const description = localize(event.description_i18n, locale) || localize(event.summary_i18n, locale);
  const isPast = event.phase === "past";
  const images = media.filter((m) => m.kind === "image");
  const videos = media.filter((m) => m.kind === "video");

  return (
    <article>
      <EventJsonLd event={event} url={publicEnv.siteUrl + getPathname({ locale, href: `/events/${slug}` })} />
      <header className="pb-12 pt-16" style={{ backgroundImage: "var(--gradient-section-alt)" }}>
        <Container>
          <Link href={isPast ? "/portfolio" : "/events"} className="text-sm text-muted hover:text-text">
            ← {t("back")}
          </Link>
          <div className="mt-6">
            <PhaseBadge phase={event.phase} />
          </div>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-text-strong text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-lg">
            <EventDates start={event.start_date} end={event.end_date} />
            {event.city && <> · {localize(event.city.name_i18n, locale)}</>}
          </p>
          {!isPast && event.registration_open && (
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/register/visitor?event=${slug}`} className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
                {t("registerVisitor")}
              </Link>
              <Link href={`/register/exhibitor?event=${slug}`} className="glass rounded-xl px-6 py-3 font-semibold text-text-strong">
                {t("registerExhibitor")}
              </Link>
            </div>
          )}
        </Container>
      </header>

      <Container className="space-y-20 py-16">
        {isPast ? (
          <section aria-labelledby="case-title" className="grid gap-10 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <h2 id="case-title" className="text-2xl font-semibold text-text-strong">
                {t("caseStudy")}
              </h2>
              {description && <p className="mt-4 whitespace-pre-line leading-relaxed text-text">{description}</p>}
            </div>
            <dl className="space-y-4 rounded-2xl border border-border p-6 text-sm">
              {event.client_name && <Fact label={t("client")} value={event.client_name} />}
              {event.city && <Fact label={t("city")} value={localize(event.city.name_i18n, locale)} />}
              <Fact label={t("date")} value={<EventDates start={event.start_date} end={event.end_date} />} />
              {scopes.length > 0 && (
                <div>
                  <dt className="text-muted">{t("scope")}</dt>
                  <dd className="mt-2 flex flex-wrap gap-2">
                    {scopes.map((s) => (
                      <span key={s.id} className="rounded-full border border-border px-3 py-1 text-xs">
                        {localize(s.name_i18n, locale)}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
              {event.visitors_count ? <Fact label={t("visitors")} value={event.visitors_count.toLocaleString(locale)} /> : null}
              {event.exhibitors_count ? <Fact label={t("exhibitorsCount")} value={event.exhibitors_count.toLocaleString(locale)} /> : null}
              {event.booth_count ? <Fact label={t("boothCount")} value={event.booth_count.toLocaleString(locale)} /> : null}
            </dl>
          </section>
        ) : (
          <>
            <section aria-labelledby="about-title" className="grid gap-10 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <h2 id="about-title" className="text-2xl font-semibold text-text-strong">
                  {t("about")}
                </h2>
                {description && <p className="mt-4 whitespace-pre-line leading-relaxed text-text">{description}</p>}
              </div>
              <VenueCard event={event} />
            </section>

            <section aria-labelledby="exhibit-title">
              <h2 id="exhibit-title" className="text-2xl font-semibold text-text-strong">
                {t("exhibitTitle")}
              </h2>
              <h3 className="mt-8 text-lg font-semibold text-text-strong">{t("whyTitle")}</h3>
              <p className="mt-2 max-w-2xl text-muted">{t("whyBody")}</p>
              <h3 className="mb-6 mt-10 text-lg font-semibold text-text-strong">{t("howToBookTitle")}</h3>
              <NumberedSteps
                steps={(["1", "2", "3", "4"] as const).map((n) => ({
                  title: t(`howToBook.${n}.title`),
                  body: t(`howToBook.${n}.body`),
                }))}
              />
              <h3 className="mt-10 text-lg font-semibold text-text-strong">{t("faqTitle")}</h3>
              <div className="mt-4 divide-y divide-border rounded-2xl border border-border">
                {(["1", "2"] as const).map((n) => (
                  <details key={n} className="group p-5">
                    <summary className="cursor-pointer font-medium text-text-strong">{t(`faq.${n}.q`)}</summary>
                    <p className="mt-2 text-muted">{t(`faq.${n}.a`)}</p>
                  </details>
                ))}
              </div>
            </section>

            {booths.length > 0 && <BoothList booths={booths} eventSlug={slug} registrationOpen={event.registration_open} />}
          </>
        )}

        <section aria-labelledby="gallery-title">
          <h2 id="gallery-title" className="text-2xl font-semibold text-text-strong">
            {t("gallery")}
          </h2>
          {images.length === 0 && videos.length === 0 && <p className="mt-4 text-muted">{t("noMedia")}</p>}
          {images.length > 0 && (
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((m) => (
                <li key={m.id} className="relative overflow-hidden rounded-xl bg-surface" style={{ aspectRatio: `${m.width ?? 4} / ${m.height ?? 3}` }}>
                  <RevealImage
                    frameClassName="absolute inset-0"
                    src={m.url}
                    alt={localize(m.caption, locale) || title}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                </li>
              ))}
            </ul>
          )}
          {videos.length > 0 && (
            <div className="mt-10 space-y-6">
              <h3 className="text-lg font-semibold text-text-strong">{t("video")}</h3>
              {videos.map((v) => (
                <video
                  key={v.id}
                  controls
                  preload="none"
                  playsInline
                  poster={v.posterUrl ?? undefined}
                  className="w-full rounded-xl bg-surface"
                  aria-label={localize(v.caption, locale) || title}
                >
                  <source src={v.url} type="video/mp4" />
                </video>
              ))}
            </div>
          )}
        </section>
      </Container>
    </article>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 text-text-strong">{value}</dd>
    </div>
  );
}
