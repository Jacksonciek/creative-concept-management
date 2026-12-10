import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("privacy"), alternates: await alternatesFor("/privacy") };
}

// Draft text: must be reviewed by a qualified person in all three languages (CLAUDE.md 6.10, 9.5).
export default async function PrivacyPage() {
  const t = await getTranslations("Privacy");
  return (
    <>
      <PageHeader title={t("title")} />
      <Container className="max-w-3xl py-16">
        <p className="rounded-xl border border-accent/40 p-4 text-sm text-accent">{t("draftNotice")}</p>
        <p className="mt-8 leading-relaxed text-text">{t("body")}</p>
      </Container>
    </>
  );
}
