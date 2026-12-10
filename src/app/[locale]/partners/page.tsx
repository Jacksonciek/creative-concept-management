import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { partners } from "@/content/partners";
import { alternatesFor } from "@/lib/seo";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("partners"), alternates: await alternatesFor("/partners") };
}

/** Full partner logo grid, the "view more" target (CLAUDE.md 6.12.10, assumption 9.20). */
export default async function PartnersPage() {
  const t = await getTranslations("Partners");
  return (
    <>
      <PageHeader title={t("title")} intro={t("pageIntro")} />
      <Container className="py-16">
        {partners.length === 0 ? (
          <p className="text-muted">{t("empty")}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
            {partners.map((p) => (
              <li key={p.logo} className="flex aspect-[3/2] items-center justify-center bg-canvas p-8">
                <Image src={p.logo} alt={p.name} width={p.width} height={p.height} className="max-h-12 w-auto" />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
