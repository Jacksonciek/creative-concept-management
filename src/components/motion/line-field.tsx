"use client";

import { useEffect, useRef } from "react";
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
    if (tone === "light") document.documentElement.setAttribute("data-lines", "");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let visible = false;
    // The strands' own position (trailing the scroll) and the time along them (faster in motion).
    let at = -1;
    let flow = 4;

    const covered = () =>
      [...document.querySelectorAll("[data-dark]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= 0 && r.bottom >= innerHeight;
      });

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (!still) raf = requestAnimationFrame(frame);
      const marker = document.querySelector<HTMLElement>("[data-lines-start]");
      const start = marker ? marker.getBoundingClientRect().top + scrollY : 0;
      const target = Math.max(0, ((scrollY - start) / innerHeight) * PARALLAX);
      if (at < 0 || still) at = target;
      const moving = Math.abs(target - at) > 0.0004;
      if (!moving && now - last < IDLE_FRAME_MS) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      const before = at;
      at += (target - at) * (1 - Math.exp(-dt / LAG_S));
      flow += dt * (1 + Math.min(RUSH, (Math.abs(at - before) / Math.max(dt, 0.001)) * RUSH));
      // The page's own strands are not seen while a dark band covers the whole screen.
      if (tone === "light" && covered()) return;
      // Soft light does not need full resolution.
      const k = Math.min(1, 1280 / innerWidth);
      const width = Math.round(innerWidth * k);
      const height = Math.round(innerHeight * k);
      const grow = host.style.getPropertyValue("--grow");
      let stop: number[] | null = null;
      if (tone === "light") {
        const heading = document.querySelector<HTMLElement>("[data-line-stop]");
        if (heading) {
          const r = heading.getBoundingClientRect();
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
          // (--form from home/line-word.tsx, where the line breaks into points of light), the
          // strand itself fades.
          const form = Number(heading.style.getPropertyValue("--form") || 0);
          const gone = Math.min(1, Math.max(0, form / 0.25));
          stop = [r.top / innerHeight, r.bottom / innerHeight, Math.max(0.05, Math.min(r.width, wide || r.width) / innerWidth / 2), Math.max(0, 1 - p * 12) * (1 - gone)];
        }
      }
      const bitmap = renderer.draw({
        width,
        height,
        y: at,
        time: flow,
        grow: grow ? Number(grow) : 1,
        dark: tone === "dark",
        // Without motion the strands are simply all there.
        lead: still ? 1000 : LEAD,
        stop,
      });
      ctx.transferFromImageBitmap(bitmap);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(tone === "dark" ? host : document.body);
    document.addEventListener("visibilitychange", kick);
    if (still) addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    return () => {
      if (tone === "light") document.documentElement.removeAttribute("data-lines");
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", kick);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
    };
  }, [tone]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 -z-10 h-lvh w-full ${className}`} />;
}
