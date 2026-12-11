import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { PageHero } from "@/components/ui/page-hero";
import { Services } from "@/components/home/services";
import { Process } from "@/components/home/process";
import { Paths } from "@/components/home/paths";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("services"), description: t("servicesDescription"), alternates: await alternatesFor("/services") };
}

export default async function ServicesPage() {
  const t = await getTranslations("ServicesPage");
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} lead={t("lead")} />
      <Services heading={false} />
      <Process />
      <Paths />
    </>
  );
}
