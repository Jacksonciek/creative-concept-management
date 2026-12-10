import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getLookups, getPublishedEvents, getSiteSettings } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { INTENTS, type Intent } from "@/lib/registration/schema";
import { alternatesFor } from "@/lib/seo";
import { whatsAppLink } from "@/lib/whatsapp";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";
import { RegistrationForm } from "@/components/register/registration-form";

function isIntent(value: string): value is Intent {
  return (INTENTS as readonly string[]).includes(value);
}

export function generateStaticParams() {
  return INTENTS.map((intent) => ({ intent }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/register/[intent]">): Promise<Metadata> {
  const { intent } = await params;
  if (!isIntent(intent)) return {};
  const t = await getTranslations("Register");
  return {
    title: t(`${intent}Title`),
    alternates: await alternatesFor(`/register/${intent}`),
    // Forms carry no search value of their own; keep them out of the index.
    robots: { index: false },
  };
}

export default async function RegisterIntentPage({ params }: PageProps<"/[locale]/register/[intent]">) {
  const { intent } = await params;
  if (!isIntent(intent)) notFound();

  const [t, locale, events, { eventTypes }, settings] = await Promise.all([
    getTranslations("Register"),
    getLocale() as Promise<AppLocale>,
    getPublishedEvents(),
    getLookups(),
    getSiteSettings(),
  ]);
  const open = events
    .filter((e) => e.phase !== "past" && e.registration_open)
    .map((e) => ({ slug: e.slug, title: localize(e.title_i18n, locale) }));
  const typeOptions = eventTypes.map((x) => ({ value: x.slug, label: localize(x.name_i18n, locale) }));
  const form = (
    <RegistrationForm
      intent={intent}
      events={open}
      eventTypes={typeOptions}
      whatsappUrl={whatsAppLink(settings.contact.whatsapp)}
    />
  );

  return (
    <>
      <PageHeader title={t(`${intent}Title`)} intro={t(`${intent}.body`)} />
      <Container className="max-w-2xl py-12">
        {/* The form reads ?event= and ?booth= for prefill, which needs a Suspense boundary. */}
        <Suspense>{form}</Suspense>
      </Container>
    </>
  );
}
