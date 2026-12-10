import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { partners, type Partner } from "@/content/partners";
import { getLookups } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { Container, SectionHeading } from "@/components/sections/section-heading";
import { DepthEntrance } from "@/components/motion/depth-entrance";

/**
 * Partners (CLAUDE.md 6.12.10): two CSS marquee rows (top scrolls right, bottom left),
 * duplicated sets are aria-hidden, rows pause on hover/focus, static under reduced motion.
 * DepthEntrance plays the entrance before the rows.
 */
export async function PartnersMarquee() {
  const [t, locale, { cities }] = await Promise.all([
    getTranslations("Partners"),
    getLocale() as Promise<AppLocale>,
    getLookups(),
  ]);
  const half = Math.ceil(partners.length / 2);
  const rows = [partners.slice(0, half), partners.slice(half)].filter((r) => r.length > 0);

  return (
    <section aria-labelledby="partners-title" className="py-24">
      <DepthEntrance tiles={partners.map((p) => ({ src: p.logo, alt: p.name, width: p.width, height: p.height }))}>
        <Container>
          <SectionHeading id="partners-title" title={t("title")} />
        </Container>
      </DepthEntrance>
      {rows.length > 0 ? (
        <div className="mt-12 space-y-6">
          {rows.map((row, i) => (
            <MarqueeRow key={i} items={row} direction={i === 0 ? "right" : "left"} />
          ))}
        </div>
      ) : (
        <Container>
          <p className="mt-6 text-muted">{t("empty")}</p>
        </Container>
      )}
      <Container className="mt-10 flex flex-wrap items-center justify-between gap-6">
        <Link href="/partners" className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold hover:bg-white/5">
          {t("viewMore")}
        </Link>
        {cities.length > 0 && (
          <p className="text-sm text-muted">
            <span className="text-text">{t("cities")}:</span> {cities.map((c) => localize(c.name_i18n, locale)).join(" · ")}
          </p>
        )}
      </Container>
    </section>
  );
}

function MarqueeRow({ items, direction }: { items: Partner[]; direction: "left" | "right" }) {
  const set = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center gap-12 pr-12" aria-hidden={hidden || undefined}>
      {items.map((p) => (
        <li key={p.logo} className="shrink-0">
          <Image src={p.logo} alt={hidden ? "" : p.name} width={p.width} height={p.height} className="h-10 w-auto opacity-80" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee group flex overflow-hidden" data-direction={direction}>
      <div className="marquee-track flex">
        {set(false)}
        {set(true)}
      </div>
    </div>
  );
}
