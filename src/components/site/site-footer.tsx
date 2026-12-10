import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { whatsAppLink } from "@/lib/whatsapp";

const SOCIAL_LABELS = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  facebook: "Facebook",
  linkedin: "LinkedIn",
} as const;

export async function SiteFooter() {
  const [t, settings, locale] = await Promise.all([
    getTranslations("Footer"),
    getSiteSettings(),
    getLocale() as Promise<AppLocale>,
  ]);
  const { contact, socials } = settings;
  const socialLinks = Object.entries(socials).filter((e): e is [keyof typeof SOCIAL_LABELS, string] => !!e[1]);

  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 sm:grid-cols-3">
        <div>
          <p className="font-semibold text-text-strong">Creative Concept Management</p>
          <p className="mt-2 text-sm text-muted">{t("tagline")}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-text-strong">{t("contact")}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>
              <a href={whatsAppLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-text">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={`mailto:${contact.email}`} className="hover:text-text">
                {contact.email}
              </a>
              <span className="block text-xs">{t("emailNote")}</span>
            </li>
            {contact.address_i18n && <li>{localize(contact.address_i18n, locale)}</li>}
          </ul>
        </div>
        <div>
          {socialLinks.length > 0 && (
            <>
              <h2 className="text-sm font-semibold text-text-strong">{t("follow")}</h2>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                {socialLinks.map(([key, url]) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-text">
                      {SOCIAL_LABELS[key]}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 pb-10 text-xs text-muted">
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
