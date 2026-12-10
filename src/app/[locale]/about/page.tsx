import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";
import { ContactCta } from "@/components/home/contact-cta";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("about"), alternates: await alternatesFor("/about") };
}

// Company and team content is static in code (CLAUDE.md 6.8); placeholders until supplied.
export default async function AboutPage() {
  const t = await getTranslations("About");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Container className="grid gap-12 py-16 md:grid-cols-2">
        <section>
          <h2 className="text-2xl font-semibold text-text-strong">{t("storyTitle")}</h2>
          <p className="mt-4 leading-relaxed text-muted">{t("storyBody")}</p>
        </section>
        <section>
          <h2 className="text-2xl font-semibold text-text-strong">{t("teamTitle")}</h2>
          <p className="mt-4 leading-relaxed text-muted">{t("teamPlaceholder")}</p>
        </section>
      </Container>
      <ContactCta />
    </>
  );
}
