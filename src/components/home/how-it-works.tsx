import { getTranslations } from "next-intl/server";
import { NumberedSteps } from "@/components/sections/numbered-steps";
import { Container, SectionHeading } from "@/components/sections/section-heading";

const STEP_IDS = ["1", "2", "3", "4"] as const;

export async function HowItWorks() {
  const t = await getTranslations("HowItWorks");
  return (
    <section aria-labelledby="how-title" className="py-24">
      <Container>
        <SectionHeading id="how-title" eyebrow={t("eyebrow")} title={t("title")} />
        <div className="mt-12">
          <NumberedSteps steps={STEP_IDS.map((id) => ({ title: t(`steps.${id}.title`), body: t(`steps.${id}.body`) }))} />
        </div>
      </Container>
    </section>
  );
}
