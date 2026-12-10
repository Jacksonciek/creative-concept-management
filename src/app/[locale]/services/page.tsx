import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { Services } from "@/components/home/services";
import { HowItWorks } from "@/components/home/how-it-works";
import { ContactCta } from "@/components/home/contact-cta";

export async function generateMetadata(): Promise<Metadata> {
  const [t, s] = await Promise.all([getTranslations("Metadata"), getTranslations("Services")]);
  return { title: t("services"), description: s("pageIntro"), alternates: await alternatesFor("/services") };
}

export default function ServicesPage() {
  return (
    <>
      <Services headingLevel="h1" />
      <HowItWorks />
      <ContactCta />
    </>
  );
}
