import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { isAppLocale, routing } from "./routing";

// Reads the locale from the `[locale]` root param (not from request headers), so
// public pages can render statically. Routes outside `[locale]` (the admin) get `id`
// plus the Indonesian-only admin messages (CLAUDE.md 9.13).
export default getRequestConfig(async ({ locale: explicit }) => {
  const segment = await rootLocale();
  const isAdmin = explicit === undefined && segment === undefined;
  const candidate = explicit ?? segment;
  const locale = isAppLocale(candidate) ? candidate : routing.defaultLocale;
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return {
    locale,
    messages: isAdmin ? { ...messages, Admin: (await import("../../messages/admin.id.json")).default } : messages,
    timeZone: "Asia/Jakarta",
  };
});
