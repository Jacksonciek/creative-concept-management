import { getTranslations } from "next-intl/server";
import { MEDAN_PLACES, MEDAN_ROUTES } from "@/content/medan-map";
import { site } from "@/content/site";
import { ScrollScene } from "@/components/motion/scroll-scene";
import { MapFit } from "./map-fit";

const VB = { x: -620, y: -560, w: 1240, h: 1120 };
const MALLS = [
  { key: "centrePoint", name: "Centre Point Mall" },
  { key: "sunPlaza", name: "Sun Plaza" },
  { key: "deliPark", name: "Delipark Mall" },
] as const;

/** Position of a place on the map plane, in percent. */
function spot([x, y]: readonly [number, number] | readonly number[]) {
  return { left: `${(((x - VB.x) / VB.w) * 100).toFixed(2)}%`, top: `${(((y - VB.y) / VB.h) * 100).toFixed(2)}%` };
}

/**
 * Map of Medan (owner point 19, ref. colorslagarriga.com): the whole real street network is seen
 * from far above at first; as the visitor scrolls, a light runs along the real roads from each of
 * three malls to the CCM office, then the camera tilts and moves in on it. At the end the office pin stands lit with
 * the address and the link to Google Maps. Street data (c) OpenStreetMap contributors.
 */
export async function MedanMap() {
  const t = await getTranslations("Map");
  return (
    <div data-dark data-dusk className="band-dark theme-dark relative">
      <ScrollScene screens={3.2} aria-labelledby="map-title" innerClassName="overflow-hidden">
        <div aria-hidden className="map-camera absolute inset-0">
          <div className="map-plane">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/map/medan-streets.svg" alt="" loading="lazy" width={1240} height={1120} className="absolute inset-0 size-full max-w-none" />
            <svg viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {MALLS.map((m, i) => (
                <g key={m.key} style={{ ["--i" as string]: i }}>
                  <path className="map-route" pathLength={1} d={MEDAN_ROUTES[m.key]} stroke="#005cff" strokeWidth="9" opacity="0.45" />
                  <path className="map-route" pathLength={1} d={MEDAN_ROUTES[m.key]} stroke="#00b8ff" strokeWidth="3.4" />
                  <path className="map-comet" pathLength={1} d={MEDAN_ROUTES[m.key]} stroke="#dff6ff" strokeWidth="5.5" />
                </g>
              ))}
            </svg>
            {MALLS.map((m) => (
              <span key={m.key} className="map-label" style={spot(MEDAN_PLACES[m.key])}>
                <span className="glass whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-text-strong">{m.name}</span>
              </span>
            ))}
            <span className="map-pin" style={spot(MEDAN_PLACES.office)}>
              <span className="map-beam" />
              <svg viewBox="0 0 48 60" className="relative w-14">
                <path d="M24 58S4 38 4 23a20 20 0 1 1 40 0c0 15-20 35-20 35Z" fill="#fff" />
                <circle cx="24" cy="23" r="8.5" fill="#005cff" />
              </svg>
            </span>
          </div>
          <MapFit />
        </div>
        <div aria-hidden className="map-shade absolute inset-0" />

        <div className="relative mx-auto flex h-full max-w-[90rem] flex-col px-6 pb-10 pt-28 sm:pb-14">
          <h2 id="map-title" className="display max-w-xl text-[clamp(2.2rem,4.2vw,4rem)] text-text-strong">
            {t("title")} <span className="accent-serif text-gradient">{t("accent")}</span>
          </h2>
          <div className="mt-4 flex flex-1 flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <p className="max-w-sm text-base leading-relaxed text-text sm:text-lg">{t("body")}</p>
            <div className="map-office glass w-full max-w-sm rounded-[1.75rem] p-6 sm:p-7">
              <p className="text-xl font-bold text-text-strong">{t("office")}</p>
              <p className="mt-2 text-sm leading-relaxed text-text">{t("officeBody")}</p>
              <a href={site.office.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5">
                {t("open")}
              </a>
            </div>
          </div>
          <p className="absolute bottom-3 left-6 text-[0.7rem] text-muted">
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              © OpenStreetMap contributors
            </a>
          </p>
        </div>
      </ScrollScene>
    </div>
  );
}
