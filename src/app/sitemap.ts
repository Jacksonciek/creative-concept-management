import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { locales, routing } from "@/i18n/routing";
import { getPublishedEvents } from "@/lib/data/public";
import { publicEnv } from "@/lib/env";

const STATIC_PATHS = ["/", "/events", "/portfolio", "/partners", "/services", "/about", "/contact", "/register", "/privacy"];

/** One entry per path with hreflang alternates for every locale (CLAUDE.md 6.9). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getPublishedEvents();
  const entries = [
    ...STATIC_PATHS.map((href) => ({ href, lastModified: undefined as string | undefined })),
    ...events.map((e) => ({ href: `/events/${e.slug}`, lastModified: e.updated_at })),
  ];
  const url = (locale: (typeof locales)[number], href: string) => publicEnv.siteUrl + getPathname({ locale, href });

  return entries.map(({ href, lastModified }) => ({
    url: url(routing.defaultLocale, href),
    lastModified,
    alternates: {
      languages: Object.fromEntries([
        ...locales.map((l) => [l, url(l, href)]),
        ["x-default", url(routing.defaultLocale, href)],
      ]),
    },
  }));
}
