import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events, type CcmEvent } from "@/content/events";
import { Cover } from "@/components/events/cover";
import { Scatter } from "@/components/motion/scatter";
import { ScrollScene } from "@/components/motion/scroll-scene";

// Places in the grid (ref. weflash.studio): two tidy rows of different widths on a 12-column
// grid; phones and tablets get two columns of three rows.
const SLOTS = [
  "lg:col-span-3",
  "lg:col-span-2",
  "lg:col-span-4",
  "lg:col-span-3",
  "lg:col-span-2",
  "lg:col-span-4",
  "max-lg:hidden lg:col-span-3",
  "max-lg:hidden lg:col-span-3",
];

/** One booth per venue; `Scatter` picks eight of them in a new random order on every visit. */
function boothPerVenue(): CcmEvent[] {
  const seen = new Set<string>();
  return events.filter((e) => e.kind === "booth" && e.city && !seen.has(e.title) && seen.add(e.title));
}

/**
 * Mall booths (frames foto/, ref. weflash.studio): on a dark band the headline stands alone, then
 * photos (a random choice on every visit) come in from the top right, swing round in a closing
 * circle and settle over it into a tidy grid of two rows; further down they drop away. The full
 * list, in order, is on /booths.
 */
export async function BoothPhotos() {
  const [t, city] = await Promise.all([getTranslations("Activations"), getTranslations("City")]);
  const total = events.filter((e) => e.kind === "booth").length;

  return (
    <div className="relative">
      <ScrollScene screens={3.4} aria-labelledby="booths-title" innerClassName="photos flex flex-col justify-center overflow-hidden px-4 sm:px-6">
        <div className="photos-title pointer-events-none absolute inset-x-0 top-1/2 px-6">
          <h2 id="booths-title" className="display mx-auto w-fit text-[clamp(3rem,min(8.5vw,17svh),9rem)] text-text-strong">
            <span className="block">{t("title")}</span>
            <span className="accent-serif text-gradient block pl-[0.9em]">{t("accent")}</span>
          </h2>
        </div>
        <div className="relative mx-auto w-full max-w-[90rem]">
          <Scatter
            className="grid h-[62svh] grid-cols-2 grid-rows-3 gap-2.5 sm:h-[64svh] sm:gap-3 lg:h-[62svh] lg:grid-cols-12 lg:grid-rows-2 lg:gap-4"
            slots={SLOTS}
            items={boothPerVenue().map((e) => (
              <Link key={e.slug} href={`/events/${e.slug}`} className="group relative block size-full overflow-hidden rounded-[0.9rem] shadow-[0_24px_60px_-20px_rgb(0_0_0/0.8)] sm:rounded-[1.25rem]">
                <Cover event={e} sizes="(min-width: 1024px) 30vw, 50vw" plain />
                <span className="absolute inset-x-0 bottom-0 p-2.5 sm:p-4">
                  <span className="block text-xs font-bold leading-tight text-text-strong sm:text-base">{e.title}</span>
                  <span className="hidden text-xs text-muted sm:block">{e.city && city(e.city)}</span>
                </span>
              </Link>
            ))}
          />
          <div className="photos-foot mt-5 flex flex-wrap items-center justify-between gap-4 sm:mt-7">
            <p className="max-w-xl text-sm text-text sm:text-base">{t("body")}</p>
            <Link href="/booths" className="btn btn-primary">
              {t("viewAll", { count: total })}
            </Link>
          </div>
        </div>
      </ScrollScene>
    </div>
  );
}
