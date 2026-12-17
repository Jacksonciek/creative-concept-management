"use client";

import { useLocale, useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { locales, type AppLocale } from "@/i18n/routing";

const SHORT: Record<AppLocale, string> = { id: "ID", en: "EN", "zh-CN": "中文" };

/**
 * Language choice in the navbar (owner point 15): a pill with a globe and the current language
 * that opens a small white menu with every language written out, the current one ticked. It is
 * our own menu rather than the browser's, so it reads clearly on light and dark bands alike.
 */
export function LanguageSwitcher({ placement = "down" }: { placement?: "down" | "up" }) {
  const t = useTranslations("Language");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        root.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    // Focus the current language, so arrow keys and Tab start there.
    root.current?.querySelector<HTMLButtonElement>("[aria-current='true']")?.focus();
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const choose = (next: AppLocale) => {
    setOpen(false);
    if (next === locale) return;
    startTransition(() => {
      // next-intl stores the choice in its locale cookie when the route changes.
      // @ts-expect-error -- params of the current route are valid for the same pathname
      router.replace({ pathname, params }, { locale: next });
    });
  };

  // Up and down arrows move between the languages.
  const onMenuKey = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("label")}: ${t(locale)}`}
        disabled={pending}
        onClick={() => setOpen((o) => !o)}
        className="lang-pill flex h-10 cursor-pointer items-center gap-1.5 rounded-full pl-3 pr-2.5 text-sm font-semibold text-text-strong"
      >
        <svg viewBox="0 0 20 20" aria-hidden className="size-4 opacity-80">
          <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M2.5 10h15M10 2.5c2.2 2.2 2.2 12.8 0 15M10 2.5c-2.2 2.2-2.2 12.8 0 15" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        {SHORT[locale]}
        <svg viewBox="0 0 12 12" aria-hidden className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      <ul
        id={menuId}
        hidden={!open}
        onKeyDown={onMenuKey}
        className={`lang-menu absolute right-0 z-50 w-48 rounded-2xl bg-white p-1.5 text-ink shadow-[0_18px_50px_-12px_rgb(2_12_19/0.45)] ring-1 ring-black/5 ${placement === "up" ? "bottom-full mb-2" : "top-full mt-2"}`}
      >
        {locales.map((l) => (
          <li key={l}>
            <button
              type="button"
              lang={l}
              aria-current={l === locale ? "true" : undefined}
              onClick={() => choose(l)}
              className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[0.95rem] font-medium text-ink transition-colors hover:bg-[#e8f1ff] hover:text-[#005cff] focus-visible:bg-[#e8f1ff] focus-visible:outline-none aria-[current=true]:font-semibold aria-[current=true]:text-[#005cff]"
            >
              <span>{t(l)}</span>
              <span className="flex items-center gap-2 text-xs font-semibold text-[#5b6b7c]">
                {SHORT[l]}
                {l === locale && (
                  <svg viewBox="0 0 16 16" aria-hidden className="size-4 text-[#005cff]">
                    <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
