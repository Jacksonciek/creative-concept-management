import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";

const SECTIONS = ["1", "2", "3", "4"] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("privacy"), alternates: await alternatesFor("/privacy") };
}

// Draft text: must be reviewed by a qualified person in all three languages (CLAUDE.md 6.10).
export default async function PrivacyPage() {
  const t = await getTranslations("Privacy");
  return (
    <article className="mx-auto max-w-3xl px-6 pb-24 pt-36 sm:pt-44">
      <h1 className="display text-5xl text-text-strong sm:text-6xl">{t("title")}</h1>
      <p className="mt-8 rounded-2xl border border-amber-300/40 p-4 text-sm text-amber-200">{t("draft")}</p>
      {SECTIONS.map((k) => (
        <section key={k} className="mt-10">
          <h2 className="text-xl font-semibold text-text-strong">{t(`sections.${k}.title`)}</h2>
          <p className="mt-3 leading-relaxed text-text">{t(`sections.${k}.body`)}</p>
        </section>
      ))}
    </article>
  );
}
