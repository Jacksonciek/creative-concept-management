import { getTranslations } from "next-intl/server";
import { Container, SectionHeading } from "@/components/sections/section-heading";
import { FlowLine } from "@/components/motion/flow-line";

export const SERVICE_IDS = ["concept", "booth", "production", "management", "mall"] as const;

/**
 * Services (CLAUDE.md 6.12.8). Content is static in code; FlowLine draws the connecting
 * line with scroll.
 */
export async function Services({ headingLevel = "h2" }: { headingLevel?: "h1" | "h2" }) {
  const t = await getTranslations("Services");
  return (
    <section aria-labelledby="services-title" className="py-24">
      <Container>
        <SectionHeading id="services-title" as={headingLevel} eyebrow={t("eyebrow")} title={t("title")} />
        <div className="mt-12">
          <FlowLine>
            <ol className="space-y-10">
              {SERVICE_IDS.map((id, i) => (
                <li key={id} data-flow-item data-reveal="up" className="flow-item relative">
                  {/* Dot centre sits on the line's node (FlowLine: 24px from its left edge). */}
                  <span aria-hidden className="flow-dot absolute -left-[38px] top-2 size-3 rounded-full" />
                  <span className="font-mono text-sm text-muted">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-1 text-2xl font-semibold text-text-strong">{t(`items.${id}.title`)}</h3>
                  <p className="mt-2 max-w-xl text-muted">{t(`items.${id}.body`)}</p>
                </li>
              ))}
            </ol>
          </FlowLine>
        </div>
      </Container>
    </section>
  );
}
