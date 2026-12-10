import { defineRouting } from "next-intl/routing";

export const locales = ["id", "en", "zh-CN"] as const;
export type AppLocale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "id",
  // Indonesian (default) has no prefix: /events. Others: /en/events, /zh-CN/events.
  localePrefix: "as-needed",
  // First visit follows Accept-Language; the choice is then stored in a cookie (CLAUDE.md 6.11).
  localeDetection: true,
});

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
