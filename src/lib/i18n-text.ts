import type { I18nText } from "@/lib/supabase/database.types";
import type { AppLocale } from "@/i18n/routing";

/** Database text fallback: requested locale, then English, then Indonesian (CLAUDE.md 6.11). */
export function localize(text: I18nText | null | undefined, locale: AppLocale): string {
  if (!text) return "";
  return nonEmpty(text[locale]) ?? nonEmpty(text.en) ?? text.id;
}

/** True when the requested locale had to fall back (admin shows a "missing" marker). */
export function isMissingTranslation(text: I18nText | null | undefined, locale: AppLocale) {
  return !text || nonEmpty(text[locale]) === undefined;
}

function nonEmpty(value: string | undefined): string | undefined {
  return value && value.trim() ? value : undefined;
}
