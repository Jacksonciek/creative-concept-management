import { defineRouting } from "next-intl/routing";

export const locales = ["id", "en", "zh-CN"] as const;
export type AppLocale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  // English (default, owner point 7) has no prefix: /events. Others: /id/events, /zh-CN/events.
  localePrefix: "as-needed",
  // The URL alone decides the language, so every visitor starts in English.
  localeDetection: false,
});

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
