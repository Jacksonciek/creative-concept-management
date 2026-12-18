import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { site } from "@/content/site";
import { whatsAppLink } from "@/lib/whatsapp";
import { FooterWord } from "./footer-word";

const SOCIAL_LABELS = { instagram: "Instagram", tiktok: "TikTok", linkedin: "LinkedIn" } as const;

export async function SiteFooter() {
  const [t, nav, city] = await Promise.all([getTranslations("Footer"), getTranslations("Nav"), getTranslations("City")]);
  const socials = (Object.entries(site.socials) as [keyof typeof SOCIAL_LABELS, string][]).filter(([, url]) => url);

  const links = [
    ["/events", nav("events")],
    ["/booths", nav("boothsLink")],
    ["/partners", nav("partners")],
    ["/services", nav("services")],
    ["/about", nav("about")],
    ["/contact", nav("contact")],
  ] as const;

  return (
    <footer data-dark className="site-footer theme-dark relative overflow-hidden">
      <div className="relative mx-auto flex max-w-[112rem] flex-wrap items-start justify-between gap-10 px-6 pt-24 sm:px-10 lg:pt-32">
        <div>
          <p className="text-sm font-semibold text-text">{t("ready")}</p>
          <h2 className="display mt-5 max-w-3xl text-[clamp(2.6rem,5.4vw,5.6rem)] text-text-strong">
            {t("title")} <span className="accent-serif text-gradient pr-2">{t("accent")}</span>
          </h2>
        </div>
        <div className="w-full max-w-sm lg:mt-9 lg:text-right">
          <a href={whatsAppLink(site.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="footer-cta flex items-center justify-center gap-3 rounded-2xl px-6 py-5 text-lg font-bold text-ink">
            {t("cta")} <span aria-hidden>→</span>
          </a>
          <p className="mt-5 text-base text-muted">
            {t("emailNote")}{" "}
            <a href={`mailto:${site.contact.email}`} className="block whitespace-nowrap py-2 text-[clamp(0.8rem,3.6vw,1rem)] font-semibold text-text-strong hover:text-accent">
              {site.contact.email}
            </a>
          </p>
        </div>
      </div>

      <div className="relative mx-auto mt-20 grid max-w-[112rem] gap-10 px-6 text-sm sm:grid-cols-[1.4fr_1fr] sm:px-10 lg:mt-28">
        <p className="max-w-md leading-relaxed text-text">{t("tagline")}</p>
        <address className="not-italic text-text sm:text-right">
          <a href={site.office.mapsUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-text-strong hover:text-accent">
            {site.office.name}
          </a>
          <br />
          {city("medan")}, {site.office.region}
        </address>
      </div>

      <FooterWord text="Creative Concept" />

      <div className="relative mx-auto flex max-w-[112rem] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-6 pb-24 pt-12 text-sm font-medium text-text-strong sm:px-10 lg:pb-14 lg:pr-28 lg:pt-20">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <FooterYear label={t.raw("rights") as string} />
          <Link href="/privacy" className="inline-block py-2 hover:underline">
            {t("privacy")}
          </Link>
        </div>
        <nav aria-label={t("explore")}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="inline-block py-2 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
            {socials.map(([key, url]) => (
              <li key={key}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block py-2 hover:underline">
                  {SOCIAL_LABELS[key]}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}

// The year is the build/revalidation year; acceptable for a copyright line.
async function FooterYear({ label }: { label: string }) {
  "use cache";
  return <p>{label.replace("{year}", String(new Date().getFullYear()))}</p>;
}
