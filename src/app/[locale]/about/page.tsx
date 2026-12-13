import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { PageHero } from "@/components/ui/page-hero";
import { Statement } from "@/components/home/statement";
import { Paths } from "@/components/home/paths";

const STORY = ["1", "2", "3"] as const;
const VALUES = ["1", "2", "3"] as const;
const TIMELINE = ["2022", "2023", "2024", "2025", "2026", "2027"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("about"), description: t("aboutDescription"), alternates: await alternatesFor("/about") };
}

export default async function AboutPage() {
  const t = await getTranslations("AboutPage");
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} lead={t("lead")} />

      <section className="mx-auto max-w-[90rem] px-6 py-16">
        <div className="grid gap-8 md:grid-cols-3">
          {STORY.map((k, i) => (
            <p key={k} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }} className="text-lg leading-relaxed text-text">
              {t(`story.${k}`)}
            </p>
          ))}
        </div>
      </section>

      <Statement />

      <section aria-labelledby="values-title" className="mx-auto max-w-[90rem] px-6 py-20">
        <h2 id="values-title" data-reveal="up" className="display text-4xl text-text-strong sm:text-5xl">
          {t("valuesTitle")}
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {VALUES.map((k, i) => (
            <li key={k} data-reveal="up" style={{ ["--reveal-delay" as string]: `${i * 90}ms` }} className="glass rounded-[1.75rem] p-7">
              <p className="accent-serif text-gradient text-4xl">{t(`values.${k}.title`)}</p>
              <p className="mt-3 text-muted">{t(`values.${k}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="timeline-title" className="mx-auto max-w-4xl px-6 py-20">
        <h2 id="timeline-title" data-reveal="up" className="display text-4xl text-text-strong sm:text-5xl">
          {t("timelineTitle")}
        </h2>
        <ol className="mt-12 border-l border-border">
          {TIMELINE.map((year) => (
            <li key={year} data-reveal="up" className="relative pb-10 pl-8 last:pb-0">
              <span aria-hidden className="absolute -left-[5px] top-2 size-2.5 rounded-full bg-accent shadow-[0_0_14px_var(--color-accent)]" />
              <p className="display text-3xl text-text-strong">{year}</p>
              <p className="mt-1 text-muted">{t(`timeline.${year}`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <Paths />
    </>
  );
}
