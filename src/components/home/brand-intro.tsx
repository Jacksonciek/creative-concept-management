"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { Countdown } from "@/components/motion/countdown";
import { LineField } from "@/components/motion/line-field";
import { splashBus } from "@/components/motion/splash-bus";
import logoFull from "../../../public/brand/ccm-logo-white.webp";
import markWhite from "../../../public/brand/ccm-mark-white-lg.png";
import type { BrandField } from "./brand-field";
import type { CardText, Corridor, Rect, WallCard } from "./intro-corridor";
import { diveIntoBooth } from "./booth-dive";
import type { MatrixCard } from "./matrix-card";
import { schedule as scheduleFrame, unschedule } from "@/components/motion/frame";

/**
 * Top of the home page, up to and including the upcoming event (owner points 5, 6, 8 and 22,
 * frames intro/007-065 of skhiladze.com with our own copy, palette and assets):
 *  - the splash (splash.tsx) bursts into a scroll-driven corridor (intro-corridor.ts): four
 *    hanging cards tell who we are (welcome, the problem, the solution, the CCM logo);
 *  - more scroll breaks the logo card into particles (brand-field.ts) that sweep over and settle
 *    on the booth card (matrix-card.ts, the slot of the future 3D booth), while the upcoming
 *    event shows on the left over the flowing gradient, the light strands rush in
 *    (line-field.tsx) and the logo flies into the navbar.
 * Everything after the opening follows the scroll position, so it also runs backwards.
 * Under reduced motion (or without WebGL) the screen starts in its final state.
 */

// Scroll lengths in screen heights: three card moves, the dissolve, a rest on the upcoming event.
// The track height in globals.css (.brand-track) is 1 + TOTAL screens. Within the card moves the
// scroll only picks the card: the camera glides to it on its own (GLIDE_MS) and the page snaps
// to that card once scrolling stops, as on the reference.
const CARD = 0.8;
// A pause on the logo card before it breaks up (owner 2026-12-19: the particles came too
// suddenly), and a longer dissolve so the front visibly sweeps over the card.
const HOLD = 0.4;
const DISSOLVE = 1.4;
const REST = 1;
const LAST = 4; // index of the logo card
const TOTAL = LAST * CARD + HOLD + DISSOLVE + REST;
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

/** Scroll position in cards (0..LAST, unclamped above) and dissolve progress (0..1) for scroll units u. */
function phases(u: number) {
  return { c: Math.max(0, u) / CARD, k: clamp01((u - LAST * CARD - HOLD) / DISSOLVE) };
}

export type Upcoming = { href: string; name: string; edition: string; venue?: string; dates: string; startDate?: string };

export function BrandIntro({ wall, upcoming }: { wall: WallCard[]; upcoming: Upcoming }) {
  const t = useTranslations("BrandIntro");
  const th = useTranslations("Hero");
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const corridorRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLCanvasElement>(null);
  const matrixRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const logoRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLImageElement>(null);
  const [stop, setStop] = useState(0);
  const [landed, setLanded] = useState(false);
  const [still, setStill] = useState(false);

  const text = (k: string): CardText => ({
    kicker: t(`cards.${k}.kicker`),
    top: t(`cards.${k}.top`),
    big: t(`cards.${k}.big`),
    // The problem cards carry two lines only; the rest is optional.
    bottom: t.has(`cards.${k}.bottom`) ? t(`cards.${k}.bottom`) : "",
    label: t.has(`cards.${k}.label`) ? t(`cards.${k}.label`) : "",
    tag: t.has(`cards.${k}.tag`) ? t(`cards.${k}.tag`) : "",
  });
  const cards = [text("1"), text("2"), text("3"), text("4")];
  const textKey = JSON.stringify({ cards, wall, intro: t("introducing") });

  useEffect(() => {
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const track = trackRef.current!;
    const stage = stageRef.current!;
    const logoEl = logoRef.current!;
    const name = nameRef.current!;
    const { cards, wall, intro } = JSON.parse(textKey) as { cards: CardText[]; wall: WallCard[]; intro: string };
    const font = getComputedStyle(document.body).fontFamily;
    root.dataset.brandLogo = "";

    let disposed = false;
    let field: BrandField | null = null;
    let corridor: Corridor | null = null;
    let matrix: MatrixCard | null = null;
    let cardLogo: Rect | null = null;
    let static_ = reduced;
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

    // Layout reads for the next frame, done in the shared frame's read phase (frame.ts).
    let tg = { u: 0, end: 0 };
    let navRect: DOMRect | null = null;
    const measure = () => {
      tg = target();
      navRect = document.querySelector<HTMLElement>(".nav-logo img")?.getBoundingClientRect() ?? null;
    };
    const place = () => {
      raf = 0;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      u = Math.abs(tg.u - u) < 0.0008 ? tg.u : u + (tg.u - u) * 0.12;
      // Pick a card from the scroll position (with a little slack), then glide to it.
      const c = phases(tg.u).c;
      let next = pick;
      if (snapY !== null && Math.abs(scrollY - snapY) < 3) {
        snapY = null;
        base = pick;
      }
      if (c >= LAST) next = base = LAST;
      else if (snapY !== null) next = pick;
      else if (c > base + PICK) next = Math.min(LAST, Math.max(base + 1, Math.ceil(c - PICK)));
      else if (c < base - PICK) next = Math.max(0, Math.min(base - 1, Math.floor(c + PICK)));
      else next = base;
      if (static_) next = LAST;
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
      const kRaw = travel > LAST - 0.02 ? phases(u).k : 0;
      // Eased towards the scroll, frame-rate independent, so a fast flick still plays as a sweep.
      kShown = static_ || Math.abs(kRaw - kShown) < 0.001 ? kRaw : kShown + (kRaw - kShown) * (1 - Math.exp(-dt * 4.5));
      const k = kShown;
      corridor?.set(travel, k);
      field?.setProgress(k);

      const s = Math.min(LAST, Math.round(travel));
      if (s !== lastStop) setStop((lastStop = s));
      const isLanded = k > 0.85;
      if (isLanded !== lastLanded) setLanded((lastLanded = isLanded));
      stage.style.setProperty("--k", k.toFixed(4));
      // The light strands rush in while the card breaks up (line-field.tsx).
      stage.style.setProperty("--grow", smooth(0.45, 1, k).toFixed(4));
      // The navbar stays put while the intro track is on screen.
      root.dataset.navHold = String(Math.round(tg.end + innerHeight * 0.6));

      // The logo: from the last card straight into the navbar while the card breaks up.
      const d = static_ ? 1 : ease(smooth(0.05, 0.8, k));
      if (navRect) {
        const n = toRect(navRect);
        const w = n.w / MARK.w;
        const dock: Rect = { x: n.x - MARK.x * w, y: n.y, w, h: 0 };
        const from = cardLogo ?? dock;
        const r = lerpRect(from, dock, d);
        logoEl.style.width = `${from.w}px`;
        logoEl.style.transform = `translate3d(${r.x}px, ${r.y}px, 0) scale(${r.w / from.w})`;
      }
      logoEl.style.opacity = k > 0 ? "1" : "0";
      name.style.opacity = String(1 - smooth(0, 0.35, d));
      const docked = d >= 0.999;
      if (docked !== lastDocked) {
        lastDocked = docked;
        logoEl.style.visibility = docked ? "hidden" : "visible";
        if (docked) root.dataset.brandDocked = "";
        else delete root.dataset.brandDocked;
      }
      if (Math.abs(tg.u - u) > 0.0008 || gp < 1 || travelV !== 0 || kShown !== kRaw) schedule();
    };
    const job = { read: measure, write: place };
    // Once scrolling stops among the cards, settle the page on the picked card.
    const snap = () => {
      if (static_ || root.dataset.splash) return;
      const tg = target();
      if (tg.u >= LAST * CARD) return;
      const len = track.offsetHeight - stage.offsetHeight;
      const top = track.getBoundingClientRect().top + scrollY;
      const y = top + ((pick * CARD) / TOTAL) * len;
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
      if (raf) return;
      raf = 1;
      scheduleFrame(job);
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
        field.setTarget(c.points, c.colors, c.cell);
      }
      schedule();
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", remeasure);

    const goStatic = () => {
      static_ = true;
      setStill(true);
    };

    (async () => {
      const logo = new Image();
      logo.src = logoFull.src;
      const [{ createBrandField }, corridorMod, { createMatrixCard }] = await Promise.all([
        import("./brand-field"),
        reduced ? null : import("./intro-corridor"),
        import("./matrix-card"),
        logo.decode().catch(() => {}),
        document.fonts?.ready,
      ]);
      if (disposed) return;
      splashBus.progress = 0.7;

      matrix = createMatrixCard(matrixRef.current!, { font, animate: !reduced });
      try {
        field = createBrandField(fieldRef.current!, { animate: !reduced });
        if (corridorMod) corridor = corridorMod.createCorridor(corridorRef.current!, { cards, wall, logo, font, intro });
      } catch {
        corridor?.dispose();
        corridor = null;
      }
      if (!corridor) goStatic();
      // Let the shaders compile in the background while the splash plays (at most 2.5 s).
      if (corridor) {
        splashBus.progress = 0.85;
        await Promise.race([corridor.ready(), new Promise((r) => setTimeout(r, 2500))]);
        if (disposed) return;
      }
      remeasure();
      u = target().u;
      // The splash opens the corridor when it has finished; without a splash it starts at once.
      const scene = corridor;
      if (root.dataset.splash && scene) splashBus.open = () => scene.start(true);
      else scene?.start(false);
      splashBus.progress = 1;
      schedule();
    })();

    return () => {
      disposed = true;
      unschedule(job);
      removeEventListener("scroll", onScroll);
      removeEventListener("wheel", userInput);
      removeEventListener("touchstart", userInput);
      removeEventListener("keydown", userInput);
      clearTimeout(snapTimer);
      removeEventListener("resize", remeasure);
      field?.dispose();
      corridor?.dispose();
      matrix?.dispose();
      splashBus.open = null;
      splashBus.progress = 0;
      delete root.dataset.brandLogo;
      delete root.dataset.brandDocked;
      delete root.dataset.navHold;
    };
  }, [textKey]);

  return (
    <>
      <section ref={trackRef} data-brand-intro aria-labelledby="upcoming-title" className="brand-track relative" data-still={still ? "" : undefined}>
        {/* Where the light strands of the page begin: the moment the upcoming event has settled. */}
        <span aria-hidden data-lines-start className="brand-lines-start absolute" />
        <div ref={stageRef} data-dark className="band-dark theme-dark sticky top-0 h-svh min-h-[40rem] overflow-hidden">
          <canvas ref={corridorRef} aria-hidden className="brand-corridor absolute inset-0 size-full" />
          {/* The flowing gradient that replaces the corridor, with the particles over it. */}
          <canvas ref={fieldRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
          <LineField tone="dark" className="!z-[1]" />

          <h1 className="sr-only">{t("h1")}</h1>
          <div
            className="brand-what relative z-10 mx-auto grid h-full max-w-[90rem] items-center gap-6 px-6 pb-8 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-14 max-lg:content-center"
            data-on={landed ? "" : undefined}
            inert={!landed}
          >
            <div className="brand-what-list">
              <p className="glass inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full px-4 py-2 text-xs font-semibold text-text-strong">
                <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-accent-bright motion-reduce:animate-none" />
                {th("eyebrow")}
                {upcoming.venue && <span className="font-medium text-text/80">{upcoming.venue}</span>}
              </p>
              <h2 id="upcoming-title" className="display mt-5 text-[clamp(2.2rem,4.4vw,4.6rem)] text-text-strong">
                {upcoming.name} <span className="accent-serif text-gradient block pr-2">{upcoming.edition}</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-text sm:text-base">{th("lead")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={`${upcoming.href}#booking`} className="btn btn-primary">
                  {th("ctaBooth")}
                </Link>
                <Link href={upcoming.href} className="btn glass text-text-strong">
                  {th("ctaPlan")}
                </Link>
              </div>
              {upcoming.startDate ? (
                <div className="mt-6">
                  <Countdown startDate={upcoming.startDate} />
                </div>
              ) : (
                <p className="mt-5 text-sm text-muted">{upcoming.dates}</p>
              )}
            </div>

            {/* Clicking the booth flies the camera into it, then opens the booth booking (booth-dive.ts). */}
            <Link
              href={`${upcoming.href}#booking`}
              data-no-transition
              onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matrixRef.current) return;
                e.preventDefault();
                diveIntoBooth(
                  matrixRef.current,
                  () => router.push(`${upcoming.href}#booking`),
                  () => !!document.getElementById("booking"),
                );
              }}
              className="brand-what-card relative block aspect-[7/5] max-h-[68svh] w-full cursor-pointer overflow-hidden rounded-[1.75rem] max-lg:max-h-[34svh]"
            >
              <canvas ref={matrixRef} aria-hidden className="absolute inset-0 size-full" />
              <span className="glass pointer-events-none absolute bottom-4 left-4 rounded-full px-4 py-2 text-xs font-semibold text-text-strong sm:text-sm">
                {th("tour")} <span aria-hidden>→</span>
              </span>
            </Link>
          </div>

          {/* Which card the camera is at. */}
          <div aria-hidden className="brand-steps absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {Array.from({ length: LAST + 1 }, (_, i) => (
              <span key={i} className="h-0.5 w-6 rounded-full" data-on={i === stop ? "" : undefined} />
            ))}
          </div>
          <span aria-hidden className="brand-hint absolute bottom-12 left-1/2 z-10 -translate-x-1/2 text-xs font-medium text-muted">
            {t("scroll")}
          </span>
        </div>
      </section>

      {/* The logo that flies from the last card into the navbar (mark only at the end). */}
      <div ref={logoRef} aria-hidden className="brand-logo pointer-events-none fixed left-0 top-0 z-[60] origin-top-left">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={nameRef} src={logoFull.src} alt="" width={720} height={587} className="brand-name block h-auto w-full" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={markWhite.src} alt="" width={561} height={431} className="absolute top-0 block h-auto" style={{ left: `${MARK.x * 100}%`, width: `${MARK.w * 100}%` }} />
      </div>
    </>
  );
}
