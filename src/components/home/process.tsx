import { getTranslations } from "next-intl/server";
import { StickySteps } from "@/components/motion/scroll-scene";
import { SectionHeading } from "@/components/ui/section-heading";
import { ProcessDrawings } from "./process-drawings";

const STEPS = ["1", "2", "3", "4"] as const;

/**
 * How we work (owner point 16, frames how-we-work/, ref. ad.boutique): a panel stays on the left
 * and draws a picture for the step being read on the right, with a large rolling step
 * number, the step's name and a line with a dot that moves on.
 */
export async function Process() {
  const t = await getTranslations("Process");
  return (
    <section aria-labelledby="process-title" className="relative mx-auto max-w-[90rem] px-6 py-28">
      <SectionHeading id="process-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
      <StickySteps className="mt-14 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div className="sticky top-20 z-10 self-start lg:top-[12svh]">
          <div className="process-panel theme-dark relative h-[38svh] overflow-hidden rounded-[2rem] lg:h-[76svh]">
            <div className="grain absolute inset-0" />
            <ProcessDrawings />
            <div aria-hidden className="steps-ui absolute inset-x-6 top-5 flex items-start justify-between gap-6 text-text-strong sm:inset-x-9 sm:top-8">
              <div className="flex items-start gap-2">
                <div className="roll display text-[clamp(2.6rem,5vw,5.2rem)] tabular-nums">
                  <div className="roll-track">
                    {STEPS.map((s) => (
                      <span key={s} className="block">
                        0{s}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="mt-1 text-sm font-semibold text-text sm:mt-2">/0{STEPS.length}</span>
              </div>
              <div className="roll mt-2 text-right text-sm font-semibold leading-6 sm:text-base">
                <div className="roll-track">
                  {STEPS.map((s) => (
                    <span key={s} className="block whitespace-nowrap">
                      {t(`steps.${s}.title`)}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div aria-hidden className="steps-ui absolute inset-x-6 bottom-6 h-px bg-white/25 sm:inset-x-9 sm:bottom-9">
              <div className="steps-line h-full bg-white" style={{ ["--n" as string]: STEPS.length }} />
              <div className="steps-dot absolute inset-0" style={{ ["--n" as string]: STEPS.length }}>
                <span className="absolute -left-1.5 -top-1.5 size-3 rounded-full bg-accent-bright" />
              </div>
            </div>
          </div>
        </div>
        <ol className="lg:py-[8svh]">
          {STEPS.map((s) => (
            <li key={s} data-step-item className="step flex min-h-[46svh] flex-col justify-center lg:min-h-[64svh]">
              <h3 className="display text-3xl text-text-strong sm:text-5xl">{t(`steps.${s}.title`)}</h3>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </StickySteps>
    </section>
  );
}
