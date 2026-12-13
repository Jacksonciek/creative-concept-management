import { getTranslations } from "next-intl/server";
import { StepsSpy } from "@/components/motion/steps-spy";
import { SectionHeading } from "@/components/ui/section-heading";

const STEPS = ["1", "2", "3", "4"] as const;

/** Numbered process; the row crossing mid-screen lights up (CLAUDE.md 6.12.7). */
export async function Process() {
  const t = await getTranslations("Process");
  return (
    <section aria-labelledby="process-title" className="wash mx-auto grid max-w-[90rem] gap-12 px-6 py-24 lg:grid-cols-[1fr_1.3fr]">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <SectionHeading id="process-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
      </div>
      <StepsSpy className="space-y-4">
        {STEPS.map((s) => (
          <li key={s} data-step className="step glass flex gap-6 rounded-[1.75rem] p-7">
            <span className="display text-5xl text-accent">0{s}</span>
            <div>
              <h3 className="text-xl font-bold text-text-strong">{t(`steps.${s}.title`)}</h3>
              <p className="mt-2 leading-relaxed text-muted">{t(`steps.${s}.body`)}</p>
            </div>
          </li>
        ))}
      </StepsSpy>
    </section>
  );
}
