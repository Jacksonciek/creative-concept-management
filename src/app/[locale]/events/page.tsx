import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getPublishedEvents } from "@/lib/data/public";
import { alternatesFor } from "@/lib/seo";
import { EventCard } from "@/components/events/event-card";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("events"), alternates: await alternatesFor("/events") };
}

export default async function EventsPage() {
  const [t, events] = await Promise.all([getTranslations("Events"), getPublishedEvents()]);
  const current = events.filter((e) => e.phase !== "past");

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Container className="py-12">
        {current.length === 0 ? (
          <p className="text-muted">
            {t("empty")}{" "}
            <Link href="/portfolio" className="text-accent hover:underline">
              →
            </Link>
          </p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {current.map((e, i) => (
              <li key={e.id}>
                <EventCard event={e} priority={i < 3} />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
