"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type AppLocale } from "@/i18n/routing";

const SHORT: Record<AppLocale, string> = { id: "ID", en: "EN", "zh-CN": "中文" };

export function LanguageSwitcher() {
  const t = useTranslations("Language");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative block">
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
        className="h-10 cursor-pointer appearance-none rounded-full bg-ink/[0.05] pl-3.5 pr-7 text-sm font-medium text-text-strong hover:bg-ink/10"
      >
        {locales.map((l) => (
          <option key={l} value={l} className="bg-surface text-text" lang={l} label={t(l)}>
            {SHORT[l]}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 12 12" aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-3 -translate-y-1/2 text-muted">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </label>
  );
}
