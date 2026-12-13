import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { SectionHeading } from "@/components/ui/section-heading";

/** The three ways in (owner point 11): exhibitor, visitor, client/partner. */
export async function Paths() {
  const t = await getTranslations("Paths");
  const featured = events.find((e) => e.featured)!;
  const paths = [
    { key: "exhibitor", href: `/events/${featured.slug}#booking`, style: "bg-brand" },
    { key: "visitor", href: `/events/${featured.slug}#booking`, style: "glass text-text-strong" },
    { key: "collab", href: "/contact", style: "theme-dark bg-ink text-text-strong" },
  ] as const;

  return (
    <section aria-labelledby="paths-title" className="mx-auto max-w-[90rem] px-6 py-24">
      <SectionHeading id="paths-title" title={t("title")} accent={t("accent")} />
      <ul className="mt-14 grid gap-5 lg:grid-cols-3">
        {paths.map((p, i) => (
          <li key={p.key} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>
            <Link href={p.href} className={`group flex h-full min-h-72 flex-col justify-between rounded-[2rem] p-8 transition-transform duration-500 hover:-translate-y-1.5 ${p.style}`}>
              <h3 className="display text-4xl">{t(`${p.key}.title`)}</h3>
              <div>
                <p className="leading-relaxed opacity-80">{t(`${p.key}.body`)}</p>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold">
                  {t(`${p.key}.cta`)}
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
