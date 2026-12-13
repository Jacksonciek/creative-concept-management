import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { mapEmbedUrl, site } from "@/content/site";
import { alternatesFor } from "@/lib/seo";
import { whatsAppLink } from "@/lib/whatsapp";
import { PageHero } from "@/components/ui/page-hero";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("contact"), description: t("contactDescription"), alternates: await alternatesFor("/contact") };
}

export default async function ContactPage() {
  const t = await getTranslations("ContactPage");
  const { contact, office } = site;
  const cards = [
    { title: t("whatsapp"), body: t("whatsappBody"), href: whatsAppLink(contact.whatsapp), cta: `+${contact.whatsapp}`, external: true },
    { title: t("email"), body: t("emailBody"), href: `mailto:${contact.email}`, cta: contact.email, external: false },
    { title: t("office"), body: t("officeBody"), href: office.mapsUrl, cta: t("directions"), external: true },
  ];

  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} lead={t("lead")} />
      <section className="mx-auto max-w-[90rem] px-6 pb-24">
        <ul className="grid gap-5 md:grid-cols-3">
          {cards.map((c, i) => (
            <li key={c.title} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>
              <a
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="glass group flex h-full flex-col rounded-[1.75rem] p-7 transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{c.title}</span>
                <span className="mt-3 text-muted">{c.body}</span>
                <span className="mt-auto break-all pt-6 text-lg font-semibold text-text-strong">
                  {c.cta} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div data-reveal="up" className="glass mt-8 overflow-hidden rounded-[2rem] p-2">
          <iframe
            title={t("mapTitle")}
            src={mapEmbedUrl(office.lat, office.lng)}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[420px] w-full rounded-[1.6rem] border-0 grayscale-[0.3] invert-[0.9] hue-rotate-180"
          />
        </div>
      </section>
    </>
  );
}
