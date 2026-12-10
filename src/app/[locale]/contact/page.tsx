import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { AppLocale } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { alternatesFor } from "@/lib/seo";
import { whatsAppLink } from "@/lib/whatsapp";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("contact"), alternates: await alternatesFor("/contact") };
}

export default async function ContactPage() {
  const [t, locale, { contact, socials }] = await Promise.all([
    getTranslations("Contact"),
    getLocale() as Promise<AppLocale>,
    getSiteSettings(),
  ]);
  const socialLinks = Object.entries(socials).filter((e): e is [string, string] => !!e[1]);

  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Container className="grid gap-6 py-16 md:grid-cols-2">
        <a
          href={whatsAppLink(contact.whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="glass rounded-2xl p-8 transition-colors hover:border-accent"
        >
          <h2 className="text-sm text-muted">{t("whatsapp")}</h2>
          <p className="mt-2 text-2xl font-semibold text-text-strong">+{contact.whatsapp}</p>
        </a>
        <a href={`mailto:${contact.email}`} className="glass rounded-2xl p-8 transition-colors hover:border-accent">
          <h2 className="text-sm text-muted">{t("email")}</h2>
          <p className="mt-2 break-all text-2xl font-semibold text-text-strong">{contact.email}</p>
          <p className="mt-2 text-sm text-muted">{t("emailNote")}</p>
        </a>
        {contact.address_i18n && (
          <section className="rounded-2xl border border-border p-8">
            <h2 className="text-sm text-muted">{t("address")}</h2>
            <p className="mt-2 text-text-strong">{localize(contact.address_i18n, locale)}</p>
          </section>
        )}
        {socialLinks.length > 0 && (
          <section className="rounded-2xl border border-border p-8">
            <h2 className="text-sm text-muted">{t("socials")}</h2>
            <ul className="mt-2 space-y-1">
              {socialLinks.map(([key, url]) => (
                <li key={key}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="capitalize text-accent hover:underline">
                    {key}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </>
  );
}
