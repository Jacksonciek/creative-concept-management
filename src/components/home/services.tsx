import { getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/ui/section-heading";

export const SERVICE_KEYS = ["expo", "booth", "venue", "rundown", "private", "b2b"] as const;

const ICONS: Record<(typeof SERVICE_KEYS)[number], React.ReactNode> = {
  expo: <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" />,
  booth: <path d="M4 20V8h16v12M4 8l2-4h12l2 4M9 12h6M12 12v8" />,
  venue: <path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  rundown: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  private: <path d="M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-1.7 1.3-2.5 3.3-2.5 6 0 2 .8 3 2.5 3V21" />,
  b2b: <path d="M16 11a4 4 0 1 0-8 0M3 21a6 6 0 0 1 9-5.2A6 6 0 0 1 21 21M12 7V3" />,
};

/** Services as glass cards (used on the home page and /services). */
export async function Services({ heading = true }: { heading?: boolean }) {
  const t = await getTranslations("Services");
  return (
    <section aria-labelledby={heading ? "services-title" : undefined} className="mx-auto max-w-6xl px-6 py-24">
      {heading && <SectionHeading id="services-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />}
      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICE_KEYS.map((key, i) => (
          <li
            key={key}
            data-reveal="up"
            style={{ ["--reveal-delay" as string]: `${(i % 3) * 80}ms` }}
            className="glass group rounded-[1.75rem] p-7 transition-transform duration-500 hover:-translate-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-brand">
                <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {ICONS[key]}
                </svg>
              </span>
              <span aria-hidden className="font-mono text-sm text-muted">
                0{i + 1}
              </span>
            </div>
            <h3 className="mt-8 text-xl font-bold text-text-strong">{t(`items.${key}.title`)}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t(`items.${key}.body`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
