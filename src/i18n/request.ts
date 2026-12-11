import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { isAppLocale, routing } from "./routing";

// Reads the locale from the `[locale]` root param (not from request headers), so public pages
// can render statically.
export default getRequestConfig(async ({ locale: explicit }) => {
  const candidate = explicit ?? (await rootLocale());
  const locale = isAppLocale(candidate) ? candidate : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    timeZone: "Asia/Jakarta",
  };
});
