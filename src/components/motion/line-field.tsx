"use client";

import { useEffect, useRef } from "react";
import { schedule, unschedule } from "./frame";
import { lineRenderer } from "./line-renderer";

/** Scroll speed of the strands relative to the page: a little slower, so they float behind it. */
const PARALLAX = 0.9;
/** Between scrolls the strands only drift, so they need fewer frames. */
const IDLE_FRAME_MS = 1000 / 30;
/** Where the tips of the growing strands sit, in screens below the top edge: just past the
 * bottom edge, so they always reach it and never hang in the middle of the screen. */
const LEAD = 1.08;
/** How long the strands take to catch up with the scroll, in seconds (ref. ccm-background-line/:
 * they trail behind the page while it moves and settle when it stops). */
const LAG_S = 0.42;
/** How much faster the light runs along the strands while the page moves (owner 2026-12-18:
 * the movement has to be felt while scrolling). */
const RUSH = 7;

/**
 * The strands' own position (trailing the scroll) and the time along them (faster in motion),
 * shared by every field on the page, so neighbouring fields (the corridor's band, the dawn after
 * it, the page) always show the very same strands and never meet in a cut (owner 2026-12-19).
 * Advanced once per animation frame, by whichever field draws first.
 */
const shared = { at: -1, flow: 4, last: 0, stamp: -1, moving: false };

/**
 * Flowing light strands behind a part of the page (owner points 9 and 13; the drawing is in
 * line-renderer.ts). The canvas is fixed to the viewport; a dark band with `clip-path` (class
 * `band-dark`) clips its own copy, so the strands run on unbroken from band to band and only
 * change colour. `grow` (0..1, e.g. from a scroll handler) reads the CSS variable `--grow` of the
 * parent. Static under reduced motion. Decorative.
 *
 * The strands start at the element marked `data-lines-start` (the upcoming event on the home
 * page), or at the top of the page. They run on past the dark bands, which cover them (the bands
 * marked `data-line-in` / `data-line-out` fade in from white through their own gradient). The
 * element marked `data-line-stop` is the heading where they end; it is read in screen space every
 * frame, so it stays on the page while the strands themselves trail behind the scroll.
 */
export function LineField({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const host = canvas.parentElement!;
    const ctx = canvas.getContext("bitmaprenderer");
    const renderer = lineRenderer();
    if (!ctx || !renderer) return;
    // Passages fall back to a plain gradient (globals.css) when nothing draws them.
    if (tone === "light") {
      document.documentElement.setAttribute("data-lines", "");
      // A new page: the strands start where the scroll is, not where the last page left them.
      shared.at = -1;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let drawnAt = 0;
    let visible = false;

    const covered = () =>
      [...document.querySelectorAll("[data-dark]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 0 && r.bottom >= innerHeight;
      });

    // What the frame needs from the layout, read in the shared frame's read phase (frame.ts), so
    // the strands never force an extra layout between other parts' style writes.
    const seen = { start: 0, hostTop: 0, hostBottom: 0, isCovered: false, stop: null as number[] | null, grow: "" };
    let readY = NaN;
    let readAt = 0;
    const read = (now: number) => {
      if (!visible || document.hidden) return;
      seen.grow = host.style.getPropertyValue("--grow");
      // Positions only change with the scroll (or a late layout shift, caught within half a
      // second): reading them again on a still page would force a layout on every frame.
      if (scrollY === readY && now - readAt < 500) return;
      readY = scrollY;
      readAt = now;
      const marker = document.querySelector<HTMLElement>("[data-lines-start]");
      seen.start = marker ? marker.getBoundingClientRect().top + scrollY : 0;
      if (tone === "dark") {
        const r = host.getBoundingClientRect();
        seen.hostTop = r.top;
        seen.hostBottom = r.bottom;
      }
      seen.isCovered = tone === "light" && covered();
      seen.stop = null;
      if (tone === "light" && !seen.isCovered) {
        const heading = document.querySelector<HTMLElement>("[data-line-stop]");
        if (heading) {
          const r = heading.getBoundingClientRect();
          // Far from the screen the heading plays no part; skip measuring its words.
          if (r.bottom > -innerHeight && r.top < innerHeight * 3) {
            // The strands fade once the heading's scene has started to take it apart.
            const p = Number(heading.closest<HTMLElement>(".scene")?.style.getPropertyValue("--p") || 0);
            // Width of the words themselves, not of their full-width lines.
            const range = document.createRange();
            let wide = 0;
            for (const span of heading.children) {
              if (!span.firstChild) continue;
              range.selectNodeContents(span.firstChild);
              wide = Math.max(wide, range.getBoundingClientRect().width);
            }
            // The single line runs into the heading; once the words start to form out of it
            // (--form from home/line-word.tsx), the strand itself fades.
            const form = Number(heading.style.getPropertyValue("--form") || 0);
            // Still running in while the first filling lines leave it (line-word.tsx), then fading.
            const gone = Math.min(1, Math.max(0, (form - 0.1) / 0.3));
            seen.stop = [r.top / innerHeight, r.bottom / innerHeight, Math.max(0.05, Math.min(r.width, wide || r.width) / innerWidth / 2), Math.max(0, 1 - p * 12) * (1 - gone)];
          }
        }
      }
    };

    const write = (now: number) => {
      queued = false;
      if (!visible || document.hidden) return;
      if (!still) kick();
      const target = Math.max(0, ((scrollY - seen.start) / innerHeight) * PARALLAX);
      if (shared.stamp !== now) {
        shared.stamp = now;
        if (shared.at < 0 || still) shared.at = target;
        const dt = Math.min(0.1, shared.last ? (now - shared.last) / 1000 : 0);
        shared.last = now;
        const before = shared.at;
        shared.at += (target - shared.at) * (1 - Math.exp(-dt / LAG_S));
        shared.flow += dt * (1 + Math.min(RUSH, (Math.abs(shared.at - before) / Math.max(dt, 0.001)) * RUSH));
        shared.moving = Math.abs(target - shared.at) > 0.0004;
      }
      const { at, flow } = shared;
      if (!shared.moving && now - drawnAt < IDLE_FRAME_MS) return;
      // A field on a dark band shows only within its band, edge to edge with the next one, so
      // two fields never overlap (where their soft strands would add up into a bright line).
      if (tone === "dark") {
        // Its band is off the screen: nothing to draw.
        if (seen.hostBottom <= 0 || seen.hostTop >= innerHeight) return;
        const clip = `inset(${Math.max(0, seen.hostTop + 1).toFixed(1)}px 0 ${Math.max(0, innerHeight - seen.hostBottom).toFixed(1)}px 0)`;
        if (clip !== lastClip) canvas.style.clipPath = lastClip = clip;
      }
      // The page's own strands are not seen while a dark band covers the whole screen.
      if (seen.isCovered) return;
      // Strands that have not grown yet (the corridor's band before its card breaks up) are not
      // drawn at all: clear the canvas once and leave the GPU to the corridor.
      const grow = seen.grow ? Number(seen.grow) : 1;
      if (grow <= 0) {
        if (!blank) {
          blank = true;
          ctx.transferFromImageBitmap(null);
        }
        return;
      }
      blank = false;
      drawnAt = now;
      // Soft light does not need full resolution.
      const k = Math.min(1, 1280 / innerWidth);
      const width = Math.round(innerWidth * k);
      const height = Math.round(innerHeight * k);
      const bitmap = renderer.draw({
        width,
        height,
        y: at,
        time: flow,
        grow,
        dark: tone === "dark",
        // Without motion the strands are simply all there.
        lead: still ? 1000 : LEAD,
        stop: seen.stop,
      });
      // Null while the shader is still compiling (line-renderer.ts): try again next frame.
      if (bitmap) ctx.transferFromImageBitmap(bitmap);
      else drawnAt = 0;
    };
    const job = { read, write };
    let queued = false;
    let lastClip = "";
    let blank = false;
    function kick() {
      if (queued) return;
      queued = true;
      schedule(job);
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(tone === "dark" ? host : document.body);
    document.addEventListener("visibilitychange", kick);
    if (still) addEventListener("scroll", kick, { passive: true });
    const onResize = () => {
      readY = NaN;
      kick();
    };
    addEventListener("resize", onResize);
    return () => {
      if (tone === "light") document.documentElement.removeAttribute("data-lines");
      unschedule(job);
      io.disconnect();
      document.removeEventListener("visibilitychange", kick);
      removeEventListener("scroll", kick);
      removeEventListener("resize", onResize);
    };
  }, [tone]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 -z-10 h-lvh w-full ${className}`} />;
}
