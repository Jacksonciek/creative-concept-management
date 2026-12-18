import { getTranslations } from "next-intl/server";
import { SERVICE_ICONS, SERVICE_KEYS } from "@/content/services";
import { StickySteps } from "@/components/motion/scroll-scene";
import { SectionHeading } from "@/components/ui/section-heading";

/**
 * What we do (owner point 14, frames first-chat/, ref. awmedia.marketing): the heading and a huge
 * number stay on the left; the number rolls on as the glass cards on the right pass the middle of
 * the screen.
 */
export async function WhatWeDo() {
  const t = await getTranslations("Services");
  return (
    <div className="relative">
      <section aria-labelledby="services-title">
        <StickySteps className="mx-auto grid max-w-[90rem] gap-10 px-6 py-28 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-40">
          <div className="lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:self-start">
            <SectionHeading id="services-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
            <div aria-hidden className="mt-10 hidden items-end gap-6 lg:flex">
              <div className="roll roll-fade display text-[clamp(8rem,min(16vw,30svh),16rem)] text-text-strong">
                <div className="roll-track">
                  {SERVICE_KEYS.map((k, i) => (
                    <span key={k} className="block">
                      0{i + 1}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div aria-hidden className="mt-8 hidden h-px w-full max-w-md bg-white/15 lg:block">
              <div className="steps-line h-full bg-accent-bright" style={{ ["--n" as string]: SERVICE_KEYS.length }} />
            </div>
          </div>
          <ol className="space-y-5 lg:[html[data-motion=on]_&]:py-[32svh]">
            {SERVICE_KEYS.map((k) => (
              <li key={k} data-step-item className="step glass rounded-[2rem] p-7 sm:p-10">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-brand">
                  <svg viewBox="0 0 24 24" aria-hidden className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d={SERVICE_ICONS[k]} />
                  </svg>
                </span>
                <h3 className="mt-8 text-2xl font-bold text-text-strong sm:text-4xl">{t(`items.${k}.title`)}</h3>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-text sm:text-lg">{t(`items.${k}.body`)}</p>
              </li>
            ))}
          </ol>
        </StickySteps>
      </section>
    </div>
  );
}
