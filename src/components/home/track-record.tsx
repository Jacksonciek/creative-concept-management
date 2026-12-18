import { getTranslations } from "next-intl/server";
import { trackRecord } from "@/lib/events/record";
import { FireworkShow } from "@/components/motion/firework-show";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { recordStats } from "./statement";

const CARD_STYLES = ["record-blue text-white", "record-white text-ink", "record-cyan text-ink", "record-ink text-white"];
// Small line icons: a flag (founded), a star (events), a building (venues), a pin (cities).
const ICONS = [
  "M5 21V4m0 0h11l-2 4 2 4H5",
  "m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7L12 3Z",
  "M4 21V8l8-5 8 5v13M9 21v-6h6v6M4 21h16",
  "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
];

/**
 * Fireworks, then the track record (owner point 10). First the heading is lit by the bursts
 * (firework-show.tsx); then four empty slots stand in a row and, as the visitor scrolls, a card
 * drops into each one, large and tilted at first (frames track-record/, ref. freeagency.ai).
 */
export async function TrackRecord() {
  const [n, stats] = await Promise.all([getTranslations("Numbers"), recordStats()]);
  return (
    <div data-dark data-line-in data-line-out className="band-dark theme-dark relative">
      <ScrollScene screens={1.9} aria-labelledby="record-title" innerClassName="firework-stage flex items-center justify-center overflow-hidden px-6 text-center">
        <FireworkShow />
        <div className="relative max-w-5xl">
          <h2 id="record-title" className="display firework-title text-[clamp(3rem,min(7.5vw,15svh),7.5rem)]">
            {n("title")} <span className="accent-serif">{n("accent")}</span>
          </h2>
          <p className="firework-body mx-auto mt-8 max-w-xl text-lg leading-relaxed text-text">{n("body")}</p>
        </div>
      </ScrollScene>

      <ScrollScene screens={3} aria-label={n("title")} innerClassName="flex flex-col justify-center overflow-hidden px-6">
        <ul className="mx-auto grid w-full max-w-[min(68rem,calc((100svh-15rem)*2.2))] grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {stats.map((s, i) => (
            <li key={s.label} className="record-slot aspect-square w-full" style={{ ["--i" as string]: i }}>
              <div className={`record-card flex h-full flex-col justify-between rounded-[1.25rem] p-4 sm:rounded-[1.5rem] sm:p-6 ${CARD_STYLES[i]}`}>
                <div className="flex items-center justify-between">
                  <svg viewBox="0 0 24 24" aria-hidden className="size-6 sm:size-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d={ICONS[i]} />
                  </svg>
                  <span aria-hidden className="text-[0.7rem] font-bold tracking-[0.18em] opacity-70 sm:text-xs">0{i + 1}</span>
                </div>
                <div>
                  <p className="record-value tabular-nums">{s.value}</p>
                  <p className="mt-1.5 text-xs font-semibold leading-snug opacity-80 sm:mt-2 sm:text-sm">{s.label}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="record-note mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-lg font-semibold text-text-strong sm:mt-12 sm:text-xl">
          <span className="record-pill tabular-nums">{trackRecord().editions}</span> {n("editions")}
        </p>
      </ScrollScene>
    </div>
  );
}
