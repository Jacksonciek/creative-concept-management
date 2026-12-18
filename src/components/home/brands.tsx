import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { partners } from "@/content/partners";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { LineWord } from "./line-word";
import { LogoReturn } from "./logo-return";
import { partnerTiles } from "./partner-logo";

const KEYS = ["1", "2", "3", "4"] as const;
// The four reasons sit close round the mark: two on each side of it (two above and two below it on
// phones).
const PLACES = [
  "col-start-1 row-start-1 lg:self-end",
  "col-start-2 row-start-1 lg:col-start-3 lg:self-end",
  "col-start-1 row-start-3 lg:row-start-2 lg:self-start",
  "col-start-2 row-start-3 lg:col-start-3 lg:row-start-2 lg:self-start",
];

/**
 * Why brands come back (owner points 3, 7 and 15): the light strands of the page run into the
 * heading and draw it (`data-line-stop`, `.line-ink`); then it parts, the mark flies in from the
 * navbar (logo-return.tsx), the four reasons gather close round it and fly off again, and the mark
 * flies back to the navbar. Below, three rows of partner
 * logos run left, right and left (logos.png), with the full list on /partners.
 */
export async function Brands() {
  const t = await getTranslations("Why");
  const tiles = partnerTiles("h-20 w-40 sm:h-28 sm:w-56");
  const third = Math.ceil(tiles.length / 3);

  return (
    <>
      <ScrollScene screens={4} aria-labelledby="why-title" innerClassName="overflow-hidden px-4 sm:px-6">
        <h2 id="why-title" data-line-stop className="brands-title line-ink display pointer-events-none absolute inset-x-0 top-1/2 text-center text-[clamp(3.4rem,min(10vw,19svh),11rem)] text-text-strong">
          <span className="block">{t("title")}</span>
          <span className="accent-serif text-gradient block">{t("accent")}</span>
        </h2>
        <LineWord target="why-title" />
        <LogoReturn />
        <ul className="relative z-20 mx-auto grid h-full max-w-[84rem] grid-cols-2 grid-rows-[auto_minmax(7rem,1fr)_auto] content-center gap-3 py-24 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_min(24vw,17rem)_minmax(0,1fr)] lg:grid-rows-2 lg:gap-x-8 lg:gap-y-6 lg:py-[10svh]">
          {KEYS.map((k, i) => (
            <li key={k} className={`reason-card glass w-full rounded-[1.75rem] p-5 sm:p-8 lg:p-10 ${PLACES[i]}`} style={{ ["--i" as string]: i, ["--sx" as string]: i % 2 ? -1 : 1, ["--sy" as string]: i < 2 ? 1 : -1 }}>
              <h3 className="text-lg font-bold leading-tight text-text-strong sm:text-2xl lg:text-[2rem]">{t(`items.${k}.title`)}</h3>
              <p className="mt-3 text-sm leading-relaxed text-text sm:text-base lg:mt-4 lg:text-lg">{t(`items.${k}.body`)}</p>
            </li>
          ))}
        </ul>
      </ScrollScene>

      <section aria-labelledby="partners-title" className="relative py-20">
        <h2 id="partners-title" className="mx-auto max-w-[90rem] px-6 text-2xl font-bold text-text-strong sm:text-3xl">
          {t("partners")}
        </h2>
        <div className="mt-10 space-y-3 sm:space-y-4">
          {[0, 1, 2].map((row) => (
            <div key={row} className="marquee overflow-hidden" data-direction={row === 1 ? "right" : "left"}>
              <div className="marquee-track flex w-max">
                {[0, 1].map((copy) => (
                  <div key={copy} aria-hidden={copy === 1 ? true : undefined} className="flex shrink-0 gap-3 pr-3 sm:gap-4 sm:pr-4">
                    {tiles.slice(row * third, (row + 1) * third)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-10 flex max-w-[90rem] flex-wrap items-center justify-between gap-4 px-6">
          <p className="text-sm text-muted">{partners.length === 0 ? t("partnersSoon") : ""}</p>
          <Link href="/partners" className="btn btn-primary">
            {t("partnersAll")}
          </Link>
        </div>
      </section>
    </>
  );
}
