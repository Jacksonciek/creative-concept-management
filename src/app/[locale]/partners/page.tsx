import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { partners } from "@/content/partners";
import { alternatesFor } from "@/lib/seo";
import { partnerTiles } from "@/components/home/partner-logo";
import { PageHero } from "@/components/ui/page-hero";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("partners"), description: t("partnersDescription"), alternates: await alternatesFor("/partners") };
}

/** Every brand CCM has worked with (owner point 15, "view more"). */
export default async function PartnersPage() {
  const [t, why] = await Promise.all([getTranslations("PartnersPage"), getTranslations("Why")]);
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} lead={t("lead")} />
      <section aria-label={t("title")} className="mx-auto max-w-[90rem] px-6 pb-16">
        {partners.length === 0 && <p className="mb-8 text-sm text-muted">{why("partnersSoon")}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">{partnerTiles("aspect-[2/1] w-full")}</div>
      </section>
    </>
  );
}
