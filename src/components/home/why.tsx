import { getTranslations } from "next-intl/server";
import { StackCards } from "@/components/motion/stack-cards";
import { SectionHeading } from "@/components/ui/section-heading";

const KEYS = ["1", "2", "3", "4"] as const;
const STYLES = [
  "bg-brand",
  "bg-surface text-text-strong ring-1 ring-border",
  "glass text-text-strong",
  "bg-ink text-white",
];
const TILTS = ["-3deg", "2deg", "-1.5deg", "2.5deg"];

/** Reasons to hire CCM, for clients and investors: cards land one by one (ref. freeagency.ai). */
export async function Why() {
  const t = await getTranslations("Why");
  return (
    <StackCards count={KEYS.length}>
      <section aria-labelledby="why-title" className="mx-auto w-full max-w-[90rem] px-6 py-24">
        <SectionHeading id="why-title" eyebrow={t("eyebrow")} title={t("title")} accent={t("accent")} />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {KEYS.map((k, i) => (
            <li
              key={k}
              className={`stack-card flex min-h-64 flex-col justify-between rounded-[1.75rem] p-7 ${STYLES[i]}`}
              style={{ ["--tilt" as string]: TILTS[i] }}
            >
              <span className="display text-5xl opacity-60">0{k}</span>
              <div>
                <h3 className="text-xl font-bold">{t(`items.${k}.title`)}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-80">{t(`items.${k}.body`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </StackCards>
  );
}
