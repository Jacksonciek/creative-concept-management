"use client";

import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Link } from "@/i18n/navigation";

export type EventRow = {
  slug: string;
  title: string;
  subtitle?: string;
  kind: "expo" | "booth" | "managed";
  kindLabel: string;
  categoryLabel: string;
  city?: string;
  cityLabel?: string;
  year: number;
  dates: string;
  phase: "upcoming" | "ongoing" | "past";
  phaseLabel: string;
};

const KINDS = ["expo", "booth", "managed"] as const;

/** Full event list with filters kept in the URL (?kind=&city=&year=) so links can deep-link. */
export function EventsBrowser({ rows, cities }: { rows: EventRow[]; cities: { key: string; label: string }[] }) {
  const t = useTranslations("EventsPage");
  const kindT = useTranslations("Kind");
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const kind = params.get("kind") ?? "";
  const city = params.get("city") ?? "";
  const year = params.get("year") ?? "";
  const years = [...new Set(rows.map((r) => r.year))].sort((a, b) => b - a);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const q = next.toString();
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  const shown = rows.filter((r) => (!kind || r.kind === kind) && (!city || r.city === city) && (!year || String(r.year) === year));

  const chip = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${active ? "bg-text-strong text-canvas" : "bg-ink/[0.05] text-text hover:bg-ink/10"}`;

  return (
    <div>
      <div className="glass flex flex-col gap-4 rounded-[1.75rem] p-4 sm:p-5">
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">{t("filterKind")}</legend>
          <span aria-hidden className="mr-1 w-14 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            {t("filterKind")}
          </span>
          <button type="button" aria-pressed={!kind} className={chip(!kind)} onClick={() => set("kind", "")}>
            {t("all")}
          </button>
          {KINDS.map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} className={chip(kind === k)} onClick={() => set("kind", k)}>
              {kindT(k)}
            </button>
          ))}
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span className="w-14 text-xs font-semibold uppercase tracking-[0.16em] text-muted">{t("filterCity")}</span>
            <select value={city} onChange={(e) => set("city", e.target.value)} className="h-10 rounded-full bg-ink/[0.05] px-4 text-base text-text-strong sm:text-sm">
              <option value="">{t("all")}</option>
              {cities.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{t("filterYear")}</span>
            <select value={year} onChange={(e) => set("year", e.target.value)} className="h-10 rounded-full bg-ink/[0.05] px-4 text-base text-text-strong sm:text-sm">
              <option value="">{t("all")}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <p className="mt-8 text-sm text-muted" aria-live="polite">
        {t("count", { count: shown.length })}
      </p>
      {shown.length === 0 ? (
        <p className="mt-6 text-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {shown.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/events/${r.slug}`}
                className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5 px-2 py-5 transition-colors hover:bg-surface md:grid-cols-[auto_2.2fr_1.2fr_1fr_1.3fr_auto]"
              >
                <span className="hidden w-14 font-mono text-sm text-muted md:block">{r.year}</span>
                <span className="text-lg font-semibold text-text-strong">
                  {r.title}
                  {r.subtitle && <span className="accent-serif ml-2 text-accent">{r.subtitle}</span>}
                  {r.phase !== "past" && (
                    <span className="ml-3 rounded-full bg-accent/10 px-2.5 py-0.5 align-middle text-xs font-semibold text-accent">{r.phaseLabel}</span>
                  )}
                </span>
                <span className="order-3 text-sm text-muted md:order-none">{r.categoryLabel}</span>
                <span className="order-4 text-sm text-muted md:order-none">{r.cityLabel ?? ""}</span>
                <span className="order-5 col-span-2 text-sm tabular-nums text-muted md:order-none md:col-span-1">{r.dates}</span>
                <span aria-hidden className="row-start-1 text-accent transition-transform group-hover:translate-x-1 md:row-auto">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
