"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { LOGO_H, LOGO_PATHS, LOGO_W } from "./logo-outline";
import { splashBus } from "./splash-bus";

const MIN_MS = 2600; // long enough for the whole drawing and the clean-up
const MAX_MS = 7000; // never hold the visitor longer than this
const CLEAN_MS = 2250; // the construction lines fade, the clean outline stays
const OUT_MS = 380; // the outline fades out before the page opens
const OPEN_MS = 1300;

// Construction geometry of the mark, in logo units: the circles its brackets lie on, the edges
// of brackets and letters, and the slant of the letters. Most lines are drawn as close pairs,
// like the hairline doubles of a drafting sheet.
const CIRCLES = [
  { cx: 221, cy: 214, r: 219 },
  { cx: 338, cy: 214, r: 219 },
  { cx: 279, cy: 214, r: 300 },
];
const VERTICALS = [2, 94, 273, 294, 472, 557];
const HORIZONTALS = [1, 120, 214, 320, 428];
const PAIR = 7;
const DIAGONALS = [0, 200].flatMap((dx) =>
  [0, PAIR, PAIR * 2].map((o) => ({ x1: 20 + dx + o, y1: 900, x2: 325 + dx + o, y2: -480 })),
);

/**
 * Splash (owner points of 2026-12-16 and 2026-12-19, frames splash/001-023, ref. alche.studio,
 * studied frame by frame with Playwright):
 * 1. on a black screen hairline construction lines run in across the whole screen, in pairs,
 *    with faded ends, plus the circles the brackets lie on;
 * 2. the outline of the (CC) mark is traced over them (no tagline: owner, 2026-12-19);
 * 3. the construction lines fade away and only the clean outline stays;
 * 4. when the page is ready the outline fades out and the next screen opens (on the home page
 *    the corridor's ripple, elsewhere a round opening). No blue light in the splash itself: the
 *    owner wants it only in the corridor (2026-12-19).
 * A thin bar shows the real loading progress. Plays on every full page load (refresh), never on
 * internal navigation; skippable.
 */
export function Splash() {
  const t = useTranslations("Splash");
  const ref = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>(() => {});

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current!;
    if (root.dataset.splash !== "on") return;
    const home = document.querySelector("[data-brand-intro]") !== null;
    if (home) scrollTo(0, 0);
    const started = performance.now();
    let loaded = 0.2;
    let shown = 0;
    let frame = 0;
    let leaving = false;
    const timers: number[] = [];
    document.fonts?.ready.then(() => (loaded = 1));

    const open = () => {
      el.dataset.leave = home && splashBus.open ? "scene" : "page";
      splashBus.open?.();
      splashBus.open = null;
      timers.push(window.setTimeout(() => delete root.dataset.splash, OPEN_MS));
    };
    const leave = () => {
      if (leaving) return;
      leaving = true;
      cancelAnimationFrame(frame);
      el.style.setProperty("--load", "1");
      el.dataset.phase = "out";
      timers.push(window.setTimeout(open, OUT_MS));
    };
    skip.current = leave;

    const tick = (now: number) => {
      const age = now - started;
      if (age > CLEAN_MS) el.dataset.phase = "clean";
      const real = home ? Math.min(loaded, splashBus.progress) : loaded;
      shown += (Math.min(real, age / MIN_MS) - shown) * 0.12;
      el.style.setProperty("--load", shown.toFixed(3));
      if ((real >= 1 && age > MIN_MS && shown > 0.985) || age > MAX_MS) leave();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      if (leaving) delete root.dataset.splash;
    };
  }, []);

  const mark = (cls: string) => (
    <g className={cls} strokeLinejoin="round">
      {LOGO_PATHS.map((d, i) => (
        <path key={i} pathLength={1} d={d} style={{ ["--i" as string]: i }} />
      ))}
    </g>
  );

  return (
    <div ref={ref} data-splash-overlay role="status" className="splash theme-dark fixed inset-0 z-[90] hidden items-center justify-center overflow-hidden">
      <div aria-hidden className="splash-bg absolute inset-0 bg-[#010509]" />
      <div className="splash-stage relative w-[min(78vw,38rem)]">
        <svg aria-hidden viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} className="splash-mark block h-auto w-full overflow-visible" fill="none">
          <defs>
            <linearGradient id="splash-h" gradientUnits="userSpaceOnUse" x1="-1500" x2="2060" y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.3" stopColor="#fff" />
              <stop offset="0.7" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="splash-v" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-900" y2="1330">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.25" stopColor="#fff" />
              <stop offset="0.75" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="splash-guides" strokeWidth="0.8">
            {VERTICALS.map((x, i) => (
              <line key={x} pathLength={1} x1={x} x2={x + 0.01} y1={-900} y2={1330} stroke="url(#splash-v)" style={{ ["--i" as string]: i }} />
            ))}
            {HORIZONTALS.flatMap((y, i) =>
              (i % 2 ? [0, PAIR] : [0]).map((o) => (
                // A hair of slope: a gradient stroke needs a box with some height.
                <line key={`${y}-${o}`} pathLength={1} x1={-1500} x2={2060} y1={y + o} y2={y + o + 0.01} stroke="url(#splash-h)" style={{ ["--i" as string]: i + 2 }} />
              )),
            )}
            {DIAGONALS.map((d, i) => (
              <line key={`${d.x1}`} pathLength={1} {...d} stroke="#fff" style={{ ["--i" as string]: 5 + (i % 3) * 0.6 + (i >= 3 ? 2 : 0) }} />
            ))}
            {CIRCLES.map((c, i) => (
              <circle key={`${c.cx}-${c.r}`} pathLength={1} {...c} stroke="#fff" style={{ ["--i" as string]: i + 6 }} />
            ))}
          </g>
          {mark("splash-outline")}
        </svg>
        <div aria-hidden className="splash-bar mx-auto mt-12 h-px w-40 overflow-hidden bg-white/12">
          <div className="h-full w-full origin-left" />
        </div>
      </div>
      <span className="sr-only">{t("loading")}</span>
      <button
        type="button"
        onClick={() => skip.current()}
        className="splash-skip absolute bottom-6 right-6 rounded-full px-3 py-1.5 text-xs font-semibold text-white/60 transition-colors hover:text-white"
      >
        {t("skip")}
      </button>
    </div>
  );
}
