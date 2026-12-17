import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { compareNewestFirst } from "@/lib/events/phase";
import { formatEventDates } from "@/lib/events/format";
import { alternatesFor } from "@/lib/seo";
import { Cover } from "@/components/events/cover";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { CloudReveal } from "@/components/booths/cloud-reveal";
import { SectionHeading } from "@/components/ui/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    title: t("booths"),
    description: t("boothsDescription"),
    alternates: await alternatesFor("/booths"),
  };
}

/**
 * Places on a ring round the heading (frames foto/, ref. weflash.studio/projekte). The ring is
 * tipped towards the camera (globals.css .cloud-tilt), so its far half passes above the title
 * and its near half below it. Fixed per booth, so server and browser agree; only the moment each
 * one appears is random.
 */
function ring(n: number) {
  const rows = [-0.5, 0.35, -0.1, 0.6, -0.7, 0.15];
  return Array.from({ length: n }, (_, i) => ({
    angle: (i * 360) / n + ((i * 37) % 11) - 5,
    y: rows[i % rows.length],
    size: [1, 0.74, 0.88, 0.66][i % 4],
    tilt: (i % 2 ? 1 : -1) * (8 + (i % 3) * 5),
  }));
}

/**
 * Every booth (frames foto/, ref. weflash.studio/projekte). The title stands in a slowly turning
 * ring of photos that pop up one by one in a random order on every visit; scrolling on, title and
 * ring sink into the dark, and the booths rise up in two staggered columns, tipped back and
 * straightening as they come, newest first and undated ones last.
 */
export default async function BoothsPage() {
  const [t, city, category, common, locale] = await Promise.all([
    getTranslations("BoothsPage"),
    getTranslations("City"),
    getTranslations("Category"),
    getTranslations("Common"),
    getLocale(),
  ]);
  const booths = events
    .filter((e) => e.kind === "booth")
    .sort(
      (a, b) =>
        Number(!a.startDate) - Number(!b.startDate) || compareNewestFirst(a, b),
    );
  const cloud = ring(booths.length);

  return (
    <div data-dark className="band-dark theme-dark relative">
      <ScrollScene
        screens={1.6}
        aria-labelledby="booths-title"
        innerClassName="cloud-stage flex items-center justify-center overflow-hidden px-6 text-center"
      >
        <div aria-hidden className="cloud-view absolute inset-0">
          <div className="cloud-tilt">
            <CloudReveal className="cloud-ring">
              {booths.map((e, i) => (
                <li
                  key={e.slug}
                  style={{
                    ["--a" as string]: `${cloud[i].angle.toFixed(1)}deg`,
                    ["--y" as string]: cloud[i].y,
                    ["--w" as string]: cloud[i].size,
                    ["--tilt" as string]: `${cloud[i].tilt}deg`,
                  }}
                >
                  <div className="cloud-card">
                    <Cover event={e} sizes="16rem" plain />
                  </div>
                </li>
              ))}
            </CloudReveal>
          </div>
        </div>
        <div className="cloud-title relative">
          <SectionHeading
            id="booths-title"
            as="h1"
            eyebrow={t("eyebrow")}
            title={t("title")}
            accent={t("accent")}
            size="xl"
          />
          <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-text sm:text-lg">
            {t("lead", { count: booths.length })}
          </p>
        </div>
      </ScrollScene>

      {/* Two columns; the right one starts half a card lower. */}
      <ol className="relative mx-auto -mt-[45svh] grid max-w-[90rem] gap-x-6 gap-y-10 overflow-x-clip px-4 pb-28 sm:grid-flow-dense sm:grid-cols-2 sm:gap-x-8 sm:px-6 lg:gap-x-12">
        {booths.map((e, i) => (
          <li
            key={e.slug}
            data-reveal="rise"
            className={`sm:row-span-2 ${i % 2 ? "sm:col-start-2" : "sm:col-start-1"} ${i === 1 ? "sm:row-start-2" : ""}`}
            style={{ ["--reveal-delay" as string]: i % 2 ? "120ms" : "0ms" }}
          >
            <Link
              href={`/events/${e.slug}`}
              className="group block rounded-[2rem] border border-white/10 bg-white/[0.035] p-3 transition-colors duration-300 hover:border-white/25 sm:p-4"
            >
              <div className="relative aspect-[16/11] overflow-hidden rounded-[1.4rem] transition-transform duration-500 group-hover:scale-[0.985]">
                <Cover event={e} sizes="(min-width: 640px) 50vw, 100vw" plain />
              </div>
              <div className="px-2 pb-2 pt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="text-xl font-bold text-text-strong group-hover:text-accent-bright sm:text-2xl">
                    {e.title}
                  </h2>
                  <p className="text-sm text-muted">
                    {formatEventDates(e, locale) ?? common("datesTbc")}
                  </p>
                </div>
                {e.subtitle && (
                  <p className="mt-1 text-base text-text">{e.subtitle}</p>
                )}
                <p className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-text">
                  <span className="rounded-full border border-white/15 px-3 py-1">
                    {category(e.category)}
                  </span>
                  {e.city && (
                    <span className="rounded-full border border-white/15 px-3 py-1">
                      {city(e.city)}
                    </span>
                  )}
                  <span className="rounded-full border border-white/15 px-3 py-1">
                    {e.year}
                  </span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
