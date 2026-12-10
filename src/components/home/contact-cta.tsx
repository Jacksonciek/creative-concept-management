import { getTranslations } from "next-intl/server";
import { getSiteSettings } from "@/lib/data/public";
import { whatsAppLink } from "@/lib/whatsapp";
import { Container } from "@/components/sections/section-heading";

export async function ContactCta() {
  const [t, { contact }] = await Promise.all([getTranslations("ContactCta"), getSiteSettings()]);
  return (
    <section aria-labelledby="cta-title" className="py-12">
      <Container>
        <div className="rounded-3xl border border-border px-8 py-16 text-center" style={{ backgroundImage: "var(--gradient-section)" }}>
          <h2 id="cta-title" className="text-3xl font-semibold tracking-tight text-text-strong sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">{t("body")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href={whatsAppLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
              {t("whatsapp")}
            </a>
            <a href={`mailto:${contact.email}`} className="rounded-xl border border-border px-6 py-3 font-semibold text-text-strong hover:bg-white/5">
              {t("email")}
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
