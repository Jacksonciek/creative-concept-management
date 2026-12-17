"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { SPLASH_SESSION_KEY } from "./boot";
import { LOGO_H, LOGO_PATHS, LOGO_W } from "./logo-outline";
import { splashBus } from "./splash-bus";

const MIN_MS = 2400; // long enough for the drawing to finish
const MAX_MS = 6500; // never hold the visitor longer than this
const OPEN_MS = 1200;

// Construction geometry of the mark, in logo units: the circles its brackets lie on, the edges
// of brackets and letters, and the slant of the letters.
const CIRCLES = [
  { cx: 221, cy: 214, r: 219 },
  { cx: 338, cy: 214, r: 219 },
  { cx: 272, cy: 214, r: 236 },
  { cx: 287, cy: 214, r: 236 },
];
const VERTICALS = [2, 94, 273, 294, 472, 557];
const HORIZONTALS = [1, 81, 120, 320, 349, 428];
const DIAGONALS = [0, 16, 200, 216].map((dx) => ({ x1: 20 + dx, y1: 720, x2: 245 + dx, y2: -300 }));

/**
 * Splash (owner point 22, frames splash/001-020, ref. alche.studio): thin construction lines and
 * circles draw in on a black screen, the outline of the (CC) mark is traced over them, and a
 * progress bar below shows the real loading progress. Then the next screen bursts out of the
 * mark through a ripple: on the home page that is the corridor, seen from far away
 * (intro-corridor.ts draws the ripple); elsewhere a round opening grows over the page.
 * Once per session; skippable.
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
    let timer = 0;
    let leaving = false;
    document.fonts?.ready.then(() => (loaded = 1));

    const leave = () => {
      if (leaving) return;
      leaving = true;
      cancelAnimationFrame(frame);
      sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
      el.style.setProperty("--load", "1");
      // The corridor draws its own opening; other pages (or no WebGL) get the round opening.
      el.dataset.leave = home && splashBus.open ? "scene" : "page";
      splashBus.open?.();
      splashBus.open = null;
      timer = window.setTimeout(() => delete root.dataset.splash, OPEN_MS);
    };
    skip.current = leave;

    const tick = (now: number) => {
      const age = now - started;
      const real = home ? Math.min(loaded, splashBus.progress) : loaded;
      shown += (Math.min(real, age / MIN_MS) - shown) * 0.12;
      el.style.setProperty("--load", shown.toFixed(3));
      if ((real >= 1 && age > MIN_MS && shown > 0.985) || age > MAX_MS) leave();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (leaving) delete root.dataset.splash;
    };
  }, []);

  return (
    <div ref={ref} data-splash-overlay role="status" className="splash theme-dark fixed inset-0 z-[90] hidden items-center justify-center overflow-hidden">
      <div aria-hidden className="splash-bg absolute inset-0 bg-[#020c13]" />
      <div className="relative w-[min(58vw,26rem)]">
        <svg aria-hidden viewBox={`0 0 ${LOGO_W} ${LOGO_H}`} className="splash-mark block h-auto w-full overflow-visible" fill="none">
          <defs>
            <linearGradient id="splash-h" gradientUnits="userSpaceOnUse" x1="-620" x2="1180" y1="0" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.2" stopColor="#fff" />
              <stop offset="0.8" stopColor="#fff" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className="splash-guides" stroke="#fff" strokeWidth="0.9">
            {VERTICALS.map((x, i) => (
              <line key={x} pathLength={1} x1={x} x2={x} y1={-900} y2={1300} style={{ ["--i" as string]: i }} />
            ))}
            {HORIZONTALS.map((y, i) => (
              // A hair of slope: a gradient stroke needs a box with some height.
              <line key={y} pathLength={1} x1={-620} x2={1180} y1={y} y2={y + 0.01} stroke="url(#splash-h)" style={{ ["--i" as string]: i + 2 }} />
            ))}
            {DIAGONALS.map((d, i) => (
              <line key={d.x1} pathLength={1} {...d} style={{ ["--i" as string]: i + 4 }} />
            ))}
            {CIRCLES.map((c, i) => (
              <circle key={`${c.cx}`} pathLength={1} {...c} style={{ ["--i" as string]: i + 5 }} />
            ))}
          </g>
          <g className="splash-outline" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round">
            {LOGO_PATHS.map((d, i) => (
              <path key={i} pathLength={1} d={d} style={{ ["--i" as string]: i }} />
            ))}
          </g>
        </svg>
        <div aria-hidden className="splash-bar mx-auto mt-14 h-[3px] w-44 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-full origin-left rounded-full" />
        </div>
      </div>
      <span aria-hidden className="splash-ring" />
      <span aria-hidden className="splash-ring" />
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
