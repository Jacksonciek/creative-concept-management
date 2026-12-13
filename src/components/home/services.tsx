import { getTranslations } from "next-intl/server";
import { SectionHeading } from "@/components/ui/section-heading";
import { SERVICE_ICONS, SERVICE_KEYS } from "@/content/services";

/** Services as glass cards (used on the home page and /services). */
export async function Services({ heading = true }: { heading?: boolean }) {
  const t = await getTranslations("Services");
  return (
    <section aria-labelledby={heading ? "services-title" : undefined} className="mx-auto max-w-[90rem] px-6 py-24">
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
                  <path d={SERVICE_ICONS[key]} />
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
