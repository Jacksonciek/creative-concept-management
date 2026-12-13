import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { site } from "@/content/site";
import { whatsAppLink } from "@/lib/whatsapp";
import { LogoFull } from "./logo";

const SOCIAL_LABELS = { instagram: "Instagram", tiktok: "TikTok", linkedin: "LinkedIn" } as const;

export async function SiteFooter() {
  const [t, nav, city] = await Promise.all([getTranslations("Footer"), getTranslations("Nav"), getTranslations("City")]);
  const socials = (Object.entries(site.socials) as [keyof typeof SOCIAL_LABELS, string][]).filter(([, url]) => url);

  return (
    <footer className="theme-dark relative mt-32 overflow-hidden rounded-t-[2.5rem] bg-[linear-gradient(160deg,#020c13_0%,#06245a_55%,#0a4fd6_120%)]">
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(1_162_255/0.35),transparent)]" />
      <div className="relative mx-auto grid max-w-[90rem] gap-12 px-6 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <LogoFull className="h-auto w-36" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-muted">{t("tagline")}</p>
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-muted">{t("est", { year: site.foundingYear })}</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t("explore")}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {(
              [
                ["/events", nav("events")],
                ["/services", nav("services")],
                ["/about", nav("about")],
                ["/contact", nav("contact")],
              ] as const
            ).map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-text hover:text-accent">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t("contact")}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a href={whatsAppLink(site.contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="text-text hover:text-accent">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={`mailto:${site.contact.email}`} className="break-all text-text hover:text-accent">
                {site.contact.email}
              </a>
              <span className="mt-1 block text-xs text-muted">{t("emailNote")}</span>
            </li>
            {socials.map(([key, url]) => (
              <li key={key}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="text-text hover:text-accent">
                  {SOCIAL_LABELS[key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{t("office")}</h2>
          <address className="mt-4 text-sm not-italic text-text">
            {site.office.name}
            <br />
            {city("medan")}, {site.office.region}
          </address>
          <a href={site.office.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-accent">
            {t("openMaps")} ↗
          </a>
        </div>
      </div>
      <div className="relative mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-4 border-t border-border px-6 py-6 text-xs text-muted">
        <FooterYear label={t.raw("rights") as string} />
        <Link href="/privacy" className="hover:text-text">
          {t("privacy")}
        </Link>
      </div>
    </footer>
  );
}

// The year is the build/revalidation year; acceptable for a copyright line.
async function FooterYear({ label }: { label: string }) {
  "use cache";
  return <p>{label.replace("{year}", String(new Date().getFullYear()))}</p>;
}
