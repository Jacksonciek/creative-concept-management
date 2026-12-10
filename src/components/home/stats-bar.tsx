import { getFormatter, getTranslations } from "next-intl/server";
import type { SiteSettings } from "@/lib/data/public";
import { Container } from "@/components/sections/section-heading";

const KNOWN = ["events", "cities", "visitors", "exhibitors"] as const;

export async function StatsBar({ stats }: { stats: SiteSettings["stats"] }) {
  const [t, format] = await Promise.all([getTranslations("Stats"), getFormatter()]);
  const items = stats.items.filter((i): i is { key: (typeof KNOWN)[number]; value: number } =>
    (KNOWN as readonly string[]).includes(i.key),
  );
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="stats-title" className="border-y border-border py-12">
      <Container>
        <h2 id="stats-title" className="sr-only">
          {t("title")}
        </h2>
        <dl className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {items.map((item) => (
            <div key={item.key}>
              <dt className="text-sm text-muted">{t(item.key)}</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums text-text-strong sm:text-4xl">
                {format.number(item.value)}
                {item.value > 0 && "+"}
              </dd>
            </div>
          ))}
        </dl>
        {stats.placeholder && <p className="mt-6 text-xs text-muted">{t("placeholder")}</p>}
      </Container>
    </section>
  );
}
