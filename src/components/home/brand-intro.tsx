"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { INTRO_SESSION_KEY } from "@/components/motion/boot";
import { SERVICE_ICONS, SERVICE_KEYS, type ServiceKey } from "@/content/services";
import logoFull from "../../../public/brand/ccm-logo-white.webp";
import markWhite from "../../../public/brand/ccm-mark-white-lg.png";
import markNavy from "../../../public/brand/ccm-mark-navy-lg.png";
import type { BrandField } from "./brand-field";
import type { Corridor, Rect, Slide, Stop, WallCard } from "./intro-corridor";
import type { MatrixCard, Poster } from "./matrix-card";
import type { RadialLoader } from "./radial-loader";

/**
 * Top of the home page, up to and including the "What we do" screen (owner request 2026-12-14:
 * the opening of skhiladze.com as in frames intro/001-065, in its colours, with our own copy):
 *  - once per session, the radial loader (radial-loader.ts, frames 001-007): an orange dot runs
 *    round a ring of ticks, labels, spokes and poster wedges appear; then the name breaks into
 *    particles that sweep into the vanishing point and the corridor takes over;
 *  - a scroll-driven corridor (intro-corridor.ts, frames 007-046): the showreel card plays
 *    teaser slides by itself; scrolling moves the camera to cards 1-3 and then card 4, the CCM
 *    logo card;
 *  - more scroll breaks card 4 into particles (brand-field.ts) that sweep over and settle on the
 *    chevron grid of the "What we do" card (matrix-card.ts, frames 047-065), while the numbered
 *    service list shows on the left and the logo flies into the navbar (frames logo-navbar/).
 * Everything after the loader follows the scroll position, so it also runs backwards.
 * Under reduced motion (or without WebGL) the screen starts in its final state.
 */

// Scroll lengths in screen heights: four card moves, the dissolve, a rest on "What we do". The
// track height in globals.css (.brand-track) is 1 + TOTAL screens. Within the card moves the
// scroll only picks the card: the camera glides to it on its own (GLIDE_MS) and the page snaps
// to that card once scrolling stops, as on the reference.
const START = 0;
const CARD = 0.8;
const DISSOLVE = 1.1;
const REST = 1;
const TOTAL = START + 4 * CARD + DISSOLVE + REST;
const LOADER_MIN_MS = 3200;
const GLIDE_MS = 1300;
// The camera follows the eased glide through a critically damped spring (rad/s), so a new pick
// in the middle of a glide carries on from the camera's current speed instead of jerking.
const FOLLOW = 13;
// How far past a card (in cards) the scroll must go before the camera heads for the next one.
const PICK = 0.12;
// Quintic smootherstep: gentler start and stop than a cubic ease.
const easeInOut = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

// The mark's box inside the stacked logo (ccm-logo-white.webp, 720 x 587).
const MARK = { x: 80 / 720, w: 561 / 720 };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
const toRect = (r: DOMRect): Rect => ({ x: r.left, y: r.top, w: r.width, h: r.height });

/** Scroll position in cards (0..4, unclamped above) and dissolve progress (0..1) for scroll units u. */
function phases(u: number) {
  return { c: Math.max(0, u - START) / CARD, k: clamp01((u - START - 4 * CARD) / DISSOLVE) };
}

export type ServiceWork = Record<ServiceKey, { title: string; href: string }[]>;

export function BrandIntro({ wall, work }: { wall: WallCard[]; work: ServiceWork }) {
  const t = useTranslations("BrandIntro");
  const ts = useTranslations("Services");
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const corridorRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const matrixRef = useRef<HTMLCanvasElement>(null);
  const loaderRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const navyRef = useRef<HTMLImageElement>(null);
  const nameRef = useRef<HTMLImageElement>(null);
  const matrixApi = useRef<MatrixCard | null>(null);
  const skipRef = useRef<() => void>(() => {});
  const [done, setDone] = useState(false);
  const [stop, setStop] = useState(0);
  const [landed, setLanded] = useState(false);
  const [still, setStill] = useState(false);
  const [active, setActive] = useState(0);
  // Read once: an unmount/remount (dev Strict Mode) must not lose the loader.
  const playRef = useRef<boolean | null>(null);

  const slides: Slide[] = ["1", "2", "3", "4"].map((k) => ({ top: t(`cards.${k}.top`), big: t(`cards.${k}.big`), bottom: t(`cards.${k}.bottom`) }));
  const stops: Stop[] = ["1", "2", "3"].map((k) => ({ top: t(`stops.${k}.top`), big: t(`stops.${k}.big`), label: t(`stops.${k}.label`), tag: t(`stops.${k}.tag`) }));
  const posters: Poster[] = SERVICE_KEYS.map((k) => ({ word: t(`what.words.${k}`), icon: SERVICE_ICONS[k] }));
  const ring = t.raw("ring") as string[];
  const showreel = t("showreel");
  const textKey = JSON.stringify({ slides, stops, showreel, wall, posters, ring });

  useEffect(() => {
    matrixApi.current?.show(active);
  }, [active]);

  useEffect(() => {
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    playRef.current ??= root.dataset.intro === "on";
    const playLoader = playRef.current && !sessionStorage.getItem(INTRO_SESSION_KEY);
    if (playLoader) root.dataset.intro = "on";
    const track = trackRef.current!;
    const stage = stageRef.current!;
    const logoEl = logoRef.current!;
    const navy = navyRef.current!;
    const name = nameRef.current!;
    const { slides, stops, showreel, wall, posters, ring } = JSON.parse(textKey) as {
      slides: Slide[];
      stops: Stop[];
      showreel: string;
      wall: WallCard[];
      posters: Poster[];
      ring: string[];
    };
    const font = getComputedStyle(document.body).fontFamily;
    root.dataset.brandLogo = "";

    let disposed = false;
    let field: BrandField | null = null;
    let corridor: Corridor | null = null;
    let matrix: MatrixCard | null = null;
    let loader: RadialLoader | null = null;
    let cardLogo: Rect | null = null;
    let static_ = reduced;
    let introOver = !playLoader;
    let u = 0; // smoothed scroll position in screen heights
    let raf = 0;
    let lastDocked: boolean | null = null;
    let lastStop = -1;
    // The card the scroll has picked, and the camera's glide towards it.
    let pick = 0;
    let base = 0; // the card the page last settled on; scroll is measured from it
    let travel = 0;
    let travelV = 0; // the camera's speed in cards per second
    let lastNow = performance.now();
    const glide = { from: 0, to: 0, at: 0, dur: GLIDE_MS };
    let kShown = 0;
    let snapTimer = 0;
    let snapY: number | null = null; // the page is settling on a card (no re-picking meanwhile)
    let lastLanded: boolean | null = null;

    const target = () => {
      const len = track.offsetHeight - stage.offsetHeight;
      const top = track.getBoundingClientRect().top + scrollY;
      const p = len > 0 ? clamp01((scrollY - top) / len) : 1;
      return { u: static_ ? TOTAL : p * TOTAL, end: top + len };
    };

    const place = () => {
      raf = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const tg = target();
      u = Math.abs(tg.u - u) < 0.0008 ? tg.u : u + (tg.u - u) * 0.12;
      // Pick a card from the scroll position (with a little slack), then glide to it.
      const c = phases(tg.u).c;
      let next = pick;
      if (snapY !== null && Math.abs(scrollY - snapY) < 3) {
        snapY = null;
        base = pick;
      }
      if (c >= 4) next = base = 4;
      else if (snapY !== null) next = pick;
      else if (c > base + PICK) next = Math.min(4, Math.max(base + 1, Math.ceil(c - PICK)));
      else if (c < base - PICK) next = Math.max(0, Math.min(base - 1, Math.floor(c + PICK)));
      else next = base;
      if (static_) next = 4;
      if (next !== pick) {
        pick = next;
        glide.from = glide.from + (glide.to - glide.from) * easeInOut(clamp01((now - glide.at) / glide.dur));
        glide.to = pick;
        glide.at = now;
        glide.dur = GLIDE_MS * Math.min(1.6, 0.75 + 0.25 * Math.abs(glide.to - glide.from));
      }
      const gp = static_ ? 1 : clamp01((now - glide.at) / glide.dur);
      const aim = glide.from + (glide.to - glide.from) * easeInOut(gp);
      if (static_) {
        travel = aim;
        travelV = 0;
      } else {
        // Critically damped spring towards the eased aim (semi-implicit Euler).
        travelV += (FOLLOW * FOLLOW * (aim - travel) - 2 * FOLLOW * travelV) * dt;
        travel += travelV * dt;
        if (gp >= 1 && Math.abs(aim - travel) < 1e-4 && Math.abs(travelV) < 1e-3) {
          travel = aim;
          travelV = 0;
        }
      }
      // The dissolve waits until the camera has reached the logo card.
      const kRaw = travel > 3.98 ? phases(u).k : 0;
      kShown = static_ || Math.abs(kRaw - kShown) < 0.001 ? kRaw : kShown + (kRaw - kShown) * 0.14;
      const k = kShown;
      corridor?.set(travel, k);
      field?.setProgress(k);

      const s = Math.min(4, Math.round(travel));
      if (s !== lastStop) setStop((lastStop = s));
      const isLanded = k > 0.85;
      if (isLanded !== lastLanded) setLanded((lastLanded = isLanded));
      stage.style.setProperty("--k", String(k));
      // The navbar stays put while the intro track is on screen.
      root.dataset.navHold = String(Math.round(tg.end + innerHeight * 0.6));
      // Transparent dark glass navbar while the dark intro is behind it (owner 2026-12-14).
      const navDark = track.getBoundingClientRect().bottom > 72;
      if (navDark !== ("navDark" in root.dataset)) {
        if (navDark) root.dataset.navDark = "";
        else delete root.dataset.navDark;
      }

      // The logo: from card 4 straight into the navbar while the card breaks up.
      const nav = document.querySelector<HTMLElement>(".nav-logo img");
      const d = static_ ? 1 : ease(smooth(0.05, 0.8, k));
      if (nav) {
        const n = toRect(nav.getBoundingClientRect());
        const w = n.w / MARK.w;
        const dock: Rect = { x: n.x - MARK.x * w, y: n.y, w, h: 0 };
        const from = cardLogo ?? dock;
        const r = lerpRect(from, dock, d);
        logoEl.style.width = `${from.w}px`;
        logoEl.style.transform = `translate3d(${r.x}px, ${r.y}px, 0) scale(${r.w / from.w})`;
      }
      logoEl.style.opacity = k > 0 ? "1" : "0";
      // The navbar is dark glass over the intro, so the mark lands white (no navy crossfade).
      navy.style.opacity = "0";
      name.style.opacity = String(1 - smooth(0, 0.35, d));
      const docked = d >= 0.999;
      if (docked !== lastDocked) {
        lastDocked = docked;
        logoEl.style.visibility = docked ? "hidden" : "visible";
        if (docked) root.dataset.brandDocked = "";
        else delete root.dataset.brandDocked;
      }
      if (Math.abs(tg.u - u) > 0.0008 || gp < 1 || travelV !== 0 || kShown !== kRaw) raf = requestAnimationFrame(place);
    };
    // Once scrolling stops among the cards, settle the page on the picked card.
    const snap = () => {
      if (static_ || root.dataset.intro) return;
      const tg = target();
      if (tg.u >= START + 4 * CARD) return;
      const len = track.offsetHeight - stage.offsetHeight;
      const top = track.getBoundingClientRect().top + scrollY;
      const y = top + ((START + pick * CARD) / TOTAL) * len;
      if (Math.abs(y - scrollY) > 2) {
        snapY = Math.round(y);
        scrollTo({ top: y, behavior: "smooth" });
      } else base = pick;
    };
    // The visitor's own input takes over from a settle scroll.
    const userInput = () => {
      snapY = null;
    };
    addEventListener("wheel", userInput, { passive: true });
    addEventListener("touchstart", userInput, { passive: true });
    addEventListener("keydown", userInput);
    const onScroll = () => {
      schedule();
      clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snap, 160);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    const remeasure = () => {
      if (corridor) {
        cardLogo = corridor.logoRect();
        const s = corridor.sample();
        field?.setSource(s.points, s.colors);
      }
      if (matrix && field) {
        // The card's cells as they will be once the stage is pinned (the stage's own offset is
        // removed, since the particles canvas moves with it).
        const c = matrix.cells();
        const top = stage.getBoundingClientRect().top;
        for (let i = 1; i < c.points.length; i += 2) c.points[i] -= top;
        field.setTarget(c.points, c.colors);
      }
      schedule();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", remeasure);

    const goStatic = () => {
      static_ = true;
      setStill(true);
    };

    const endIntro = () => {
      if (introOver) return;
      introOver = true;
      sessionStorage.setItem(INTRO_SESSION_KEY, "1");
      corridor?.start();
      overlayRef.current?.style.setProperty("background", "transparent");
      const finish = () => {
        setDone(true);
        delete root.dataset.intro;
        loader?.dispose();
      };
      if (loader) loader.exit(finish);
      else finish();
    };

    (async () => {
      let loaded = 0;
      let shown = 0;
      let skipped = false;
      const started = performance.now();
      if (playLoader) {
        scrollTo(0, 0);
        skipRef.current = () => (skipped = true);
        const { createRadialLoader } = await import("./radial-loader");
        if (disposed) return;
        await document.fonts?.ready;
        loader = createRadialLoader(loaderRef.current!, {
          name: ["Creative", "Concept", "Management"],
          labels: ring,
          posters,
          font,
        });
        const tick = () => {
          if (disposed || introOver) return;
          shown = skipped ? 1 : Math.max(shown, Math.min((performance.now() - started) / LOADER_MIN_MS, loaded));
          loader?.setProgress(shown);
          if (shown < 1) requestAnimationFrame(tick);
          else endIntro();
        };
        requestAnimationFrame(tick);
      }

      const logo = new Image();
      logo.src = logoFull.src;
      const [{ createBrandField }, corridorMod, { createMatrixCard }] = await Promise.all([
        import("./brand-field"),
        reduced ? null : import("./intro-corridor"),
        import("./matrix-card"),
        logo.decode().catch(() => {}),
        document.fonts?.ready,
      ]);
      loaded = 0.8;
      if (disposed) return;

      matrix = createMatrixCard(matrixRef.current!, posters, { font, animate: !reduced });
      matrixApi.current = matrix;
      try {
        field = createBrandField(fieldRef.current!, { animate: !reduced });
        if (corridorMod) {
          corridor = corridorMod.createCorridor(corridorRef.current!, { slides, stops, wall, showreel, logo, font });
        }
      } catch {
        corridor?.dispose();
        corridor = null;
      }
      if (!corridor) goStatic();
      remeasure();
      u = target().u;
      loaded = 1;
      if (introOver) corridor?.start();
      schedule();
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("wheel", userInput);
      removeEventListener("touchstart", userInput);
      removeEventListener("keydown", userInput);
      clearTimeout(snapTimer);
      removeEventListener("resize", remeasure);
      field?.dispose();
      corridor?.dispose();
      matrix?.dispose();
      loader?.dispose();
      matrixApi.current = null;
      delete root.dataset.brandLogo;
      delete root.dataset.brandDocked;
      delete root.dataset.navHold;
      delete root.dataset.navDark;
      delete root.dataset.intro;
    };
  }, [textKey]);

  const key = SERVICE_KEYS[active];

  return (
    <>
      <section ref={trackRef} aria-labelledby="brand-what" className="brand-track relative" data-still={still ? "" : undefined}>
        <div ref={stageRef} className="theme-dark sticky top-0 h-svh min-h-[40rem] overflow-hidden bg-[#090c12]">
          <canvas ref={corridorRef} aria-hidden className="brand-corridor absolute inset-0 size-full" />
          {/* Particles over the plain screen that replaces the corridor; the card fades in over them. */}
          <canvas ref={fieldRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

          <h1 className="sr-only">Creative Concept Management</h1>
          <div className="brand-what relative z-10 mx-auto grid h-full max-w-[90rem] items-center gap-6 px-6 pb-8 pt-24 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] md:gap-12 max-md:content-start" data-on={landed ? "" : undefined}>
            <div className="brand-what-list max-md:order-2">
              <h2 id="brand-what" className="flex items-center gap-3 text-base font-semibold text-[#f2f2ef]">
                <svg aria-hidden viewBox="0 0 40 12" className="h-3 w-10" fill="none" stroke="#fb5e28" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M1 6c3-6 5 6 8 0s5 6 8 0 5 6 8 0 5 6 8 0 4 4 6 0" />
                </svg>
                {t("what.title")}
              </h2>
              <ol className="mt-4">
                {SERVICE_KEYS.map((k, i) => {
                  const on = i === active;
                  return (
                    <li key={k} className="border-b border-white/10">
                      <button
                        type="button"
                        aria-expanded={on}
                        tabIndex={landed ? undefined : -1}
                        onClick={() => setActive(i)}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                        className="flex w-full items-baseline gap-4 py-2 text-left"
                      >
                        <span className={`font-mono text-[0.65rem] tabular-nums ${on ? "text-[#fb5e28]" : "text-white/40"}`}>0{i + 1}</span>
                        <span className={`font-semibold leading-tight transition-colors duration-300 ${on ? "text-xl text-[#f2f2ef] md:text-2xl" : "text-lg text-white/55 hover:text-white/80 md:text-xl"}`}>
                          {ts(`items.${k}.title`)}
                        </span>
                      </button>
                      {on && (
                        <div className="brand-what-body pb-3 pl-8">
                          <p className="text-sm leading-relaxed text-white/75">{ts(`items.${k}.body`)}</p>
                          {work[k].length > 0 && (
                            <p className="mt-2 text-xs leading-relaxed text-white/50">
                              {work[k].map((w, j) => (
                                <span key={w.href}>
                                  {j > 0 && ", "}
                                  <Link href={w.href} tabIndex={landed ? undefined : -1} className="font-semibold text-white/85 underline decoration-white/30 underline-offset-2 hover:decoration-[#fb5e28]">
                                    {w.title}
                                  </Link>
                                </span>
                              ))}
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-white/45">{t("what.note")}</p>
            </div>

            <div className="brand-what-card relative aspect-[16/10] w-full overflow-hidden rounded-2xl max-md:order-1">
              <canvas ref={matrixRef} aria-hidden className="absolute inset-0 size-full" />
              <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-[#f2f2ef] px-3 py-1 text-xs font-semibold text-[#090c12]">
                {ts(`items.${key}.title`)} <span className="font-normal text-black/45">CCM</span>
              </span>
              <Link
                href="/services"
                tabIndex={landed ? undefined : -1}
                aria-label={t("what.open")}
                className="absolute bottom-4 right-4 flex size-9 items-center justify-center rounded-full bg-[#f2f2ef] text-[#090c12] transition-transform hover:scale-110"
              >
                <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Which card the camera is at: the showreel and the four cards (as on the reference). */}
          <div aria-hidden className="brand-steps absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="h-0.5 w-5 rounded-full" data-on={i === stop ? "" : undefined} />
            ))}
          </div>
          <span aria-hidden className="brand-hint absolute bottom-12 left-1/2 z-10 -translate-x-1/2 font-mono text-xs uppercase tracking-[0.2em] text-muted">
            {t("scroll")} ↓
          </span>
        </div>
      </section>

      {/* The logo that flies from card 4 into the navbar (mark only at the end). */}
      <div ref={logoRef} aria-hidden className="brand-logo pointer-events-none fixed left-0 top-0 z-[60] origin-top-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={nameRef} src={logoFull.src} alt="" width={720} height={587} className="brand-name block h-auto w-full" />
        <span className="absolute top-0" style={{ left: `${MARK.x * 100}%`, width: `${MARK.w * 100}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={markWhite.src} alt="" width={561} height={431} className="block h-auto w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={navyRef} src={markNavy.src} alt="" width={561} height={431} className="absolute inset-0 h-auto w-full opacity-0" />
        </span>
      </div>

      {/* Once per session: the radial loader. */}
      <div ref={overlayRef} data-intro-overlay className="theme-dark fixed inset-0 z-[85] hidden bg-[#090c12]" data-done={done ? "" : undefined} role="status">
        <canvas ref={loaderRef} aria-hidden className="absolute inset-0 size-full" />
        <span className="sr-only">{t("loading")}</span>
        <button
          type="button"
          onClick={() => skipRef.current()}
          className="absolute bottom-6 right-6 rounded-full px-3 py-1.5 font-mono text-xs uppercase tracking-[0.2em] text-white/50 transition-colors hover:text-white"
        >
          {t("skip")}
        </button>
      </div>
    </>
  );
}
