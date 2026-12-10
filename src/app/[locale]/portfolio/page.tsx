import type { Metadata } from "next";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getLookups, getPublishedEvents } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { alternatesFor } from "@/lib/seo";
import { EventCard } from "@/components/events/event-card";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";
import { PortfolioFilters, type FilterableItem } from "@/components/events/portfolio-filters";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("portfolio"), alternates: await alternatesFor("/portfolio") };
}

/**
 * Past events with filters (CLAUDE.md 6.6). The full list is server-rendered for SEO;
 * filtering by ?city=&year=&type= happens on the client so the page stays static.
 */
export default async function PortfolioPage() {
  const [t, locale, events, { cities, eventTypes }] = await Promise.all([
    getTranslations("Portfolio"),
    getLocale() as Promise<AppLocale>,
    getPublishedEvents(),
    getLookups(),
  ]);
  const past = events.filter((e) => e.phase === "past").reverse();

  const items: FilterableItem[] = past.map((e) => ({
    key: e.id,
    city: e.city?.slug ?? null,
    year: e.start_date.slice(0, 4),
    type: e.eventType?.slug ?? null,
    node: <EventCard event={e} />,
  }));
  const used = <T extends { slug: string }>(list: T[], field: "city" | "type") =>
    list.filter((x) => items.some((i) => i[field] === x.slug));
  const options = {
    city: used(cities, "city").map((c) => ({ value: c.slug, label: localize(c.name_i18n, locale) })),
    year: [...new Set(items.map((i) => i.year))].map((y) => ({ value: y, label: y })),
    type: used(eventTypes, "type").map((x) => ({ value: x.slug, label: localize(x.name_i18n, locale) })),
  };
  const labels = {
    city: t("city"),
    year: t("year"),
    type: t("type"),
    all: t("all"),
    reset: t("reset"),
    empty: t("empty"),
  };

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Container className="py-12">
        <Suspense fallback={<PortfolioFilters items={items} options={options} labels={labels} staticMode />}>
          <PortfolioFilters items={items} options={options} labels={labels} />
        </Suspense>
      </Container>
    </>
  );
}
