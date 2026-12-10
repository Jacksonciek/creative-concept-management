import { getLocale } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { locales, routing, type AppLocale } from "@/i18n/routing";

/** Canonical URL plus hreflang alternates for id, en, zh-CN and x-default (CLAUDE.md 6.9). */
export async function alternatesFor(href: string) {
  const locale = (await getLocale()) as AppLocale;
  const languages: Record<string, string> = Object.fromEntries(
    locales.map((l) => [l, getPathname({ locale: l, href })]),
  );
  languages["x-default"] = getPathname({ locale: routing.defaultLocale, href });
  return { canonical: getPathname({ locale, href }), languages };
}
