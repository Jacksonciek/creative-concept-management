import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { MobileMenu } from "./mobile-menu";

export const NAV_ITEMS = [
  { href: "/events", key: "events" },
  { href: "/portfolio", key: "portfolio" },
  { href: "/services", key: "services" },
  { href: "/about", key: "about" },
  { href: "/contact", key: "contact" },
] as const;

export async function SiteHeader() {
  const t = await getTranslations("Nav");
  const items = NAV_ITEMS.map((item) => ({ href: item.href, label: t(item.key) }));

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
      <div className="glass mx-auto flex max-w-6xl items-center gap-4 rounded-2xl px-4 py-2.5">
        {/* Text wordmark until the EO supplies a logo (CLAUDE.md 9.2). */}
        <Link href="/" className="mr-auto text-sm font-semibold tracking-tight text-text-strong sm:text-base">
          Creative Concept Management
        </Link>
        <nav aria-label={t("primary")} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:text-text-strong"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LanguageSwitcher />
        <Link
          href="/register/client"
          className="bg-gradient-accent hidden rounded-xl px-4 py-2 text-sm font-semibold sm:inline-block"
        >
          {t("consult")}
        </Link>
        <MobileMenu items={items} consultLabel={t("consult")} openLabel={t("openMenu")} closeLabel={t("closeMenu")} />
      </div>
    </header>
  );
}
