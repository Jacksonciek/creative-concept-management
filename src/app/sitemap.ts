import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { locales, routing } from "@/i18n/routing";
import { events } from "@/content/events";
import { publicEnv } from "@/lib/env";

const STATIC_PATHS = ["/", "/events", "/booths", "/services", "/about", "/partners", "/contact", "/privacy"];

/** One entry per path with hreflang alternates for every locale (CLAUDE.md 6.9). */
export default function sitemap(): MetadataRoute.Sitemap {
  const hrefs = [...STATIC_PATHS, ...events.map((e) => `/events/${e.slug}`)];
  const url = (locale: (typeof locales)[number], href: string) => publicEnv.siteUrl + getPathname({ locale, href });

  return hrefs.map((href) => ({
    url: url(routing.defaultLocale, href),
    alternates: {
      languages: Object.fromEntries([...locales.map((l) => [l, url(l, href)]), ["x-default", url(routing.defaultLocale, href)]]),
    },
  }));
}
