"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type AppLocale } from "@/i18n/routing";

export function LanguageSwitcher() {
  const t = useTranslations("Language");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative">
      <span className="sr-only">{t("label")}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as AppLocale;
          startTransition(() => {
            // next-intl stores the choice in its locale cookie when the route changes.
            // @ts-expect-error -- params of the current route are valid for the same pathname
            router.replace({ pathname, params }, { locale: next });
          });
        }}
        className="appearance-none rounded-lg border border-border bg-transparent py-1.5 pl-2.5 pr-7 text-sm text-text"
      >
        {locales.map((l) => (
          <option key={l} value={l} className="bg-surface text-text" lang={l}>
            {t(l)}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted">
        ▾
      </span>
    </label>
  );
}
