"use client";

import { useEffect, useRef } from "react";

/** Where the gathered strand starts, in screens above the middle of the heading. */
const LINE_UP = 0.75;
/** Distance between sampled points of the letters, in CSS pixels per 100px of font size. */
const STEP = 4.2;

type Dot = { tx: number; ty: number; s: number; side: number; r: number };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * "Why brands come back" written by the strand (owner request of 2026-12-18, ref. the particles
 * that form words on jacksonciek.my.id). The strands of the page gather into one line that runs
 * into the heading (line-renderer.ts); here that line breaks into points of light which stream
 * out of it into the letters of the heading as it comes up to the middle of the screen, and the
 * real text takes over once they are in place. It sets `--form` (0..1) on the heading, which the
 * strands and globals.css (.line-ink) read. Drawn on a fixed canvas; nothing under reduced motion.
 */
export function LineWord({ target }: { target: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.motion !== "on") return;
    const heading = document.getElementById(target);
    const canvas = ref.current;
    if (!heading || !canvas) return;
    const ctx = canvas.getContext("2d")!;
    let dots: Dot[] = [];
    let box = { w: 0, h: 0 };
    let raf = 0;
    let drawn = false;

    // Points inside the letters, relative to the heading's box, from the text as it is set.
    const sample = () => {
      const r = heading.getBoundingClientRect();
      const w = Math.ceil(r.width);
      const h = Math.ceil(r.height);
      if (!w || !h) return;
      box = { w, h };
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.fillStyle = "#fff";
      o.textBaseline = "alphabetic";
      const range = document.createRange();
      let size = 100;
      for (const span of heading.children) {
        const text = span.firstChild;
        if (!text) continue;
        const cs = getComputedStyle(span);
        size = parseFloat(cs.fontSize);
        o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        o.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
        range.selectNodeContents(text);
        const q = range.getBoundingClientRect();
        const m = o.measureText(text.textContent ?? "");
        // The glyphs' baseline inside the line box: centre the font's box in it.
        const asc = m.fontBoundingBoxAscent;
        const desc = m.fontBoundingBoxDescent;
        const base = q.top - r.top + (q.height - (asc + desc)) / 2 + asc;
        o.fillText(text.textContent ?? "", q.left - r.left, base);
      }
      const step = Math.max(2, (size * STEP) / 100);
      const px = o.getImageData(0, 0, w, h).data;
      const next: Dot[] = [];
      let i = 0;
      for (let y = step / 2; y < h; y += step) {
        for (let x = step / 2; x < w; x += step) {
          const k = (Math.floor(y) * w + Math.floor(x)) * 4 + 3;
          if (px[k] < 128) continue;
          // Fixed scatter, so the pattern is the same on every visit.
          const a = Math.sin(i * 12.9898) * 43758.5453;
          const b = Math.sin(i * 78.233) * 12543.123;
          i++;
          next.push({ tx: x + ((a - Math.floor(a)) - 0.5) * step * 0.6, ty: y + ((b - Math.floor(b)) - 0.5) * step * 0.6, s: a - Math.floor(a), side: b - Math.floor(b) - 0.5, r: 0.8 + (b - Math.floor(b)) * 0.9 });
        }
      }
      dots = next;
    };

    const frame = () => {
      raf = 0;
      const r = heading.getBoundingClientRect();
      const H = innerHeight;
      const mid = (r.top + r.bottom) / 2 / H;
      // 0 while the heading is low on the screen, 1 once it stands in the middle.
      const form = smooth(0, 1, (0.92 - mid) / 0.36);
      heading.style.setProperty("--form", form.toFixed(3));
      const show = form > 0 && form < 1 && r.bottom > 0 && r.top < H;
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(innerWidth * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(innerWidth * dpr);
        canvas.height = Math.round(H * dpr);
      }
      if (!show) {
        if (drawn) ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawn = false;
        return;
      }
      if (Math.abs(r.width - box.w) > 2) sample();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, innerWidth, H);
      ctx.globalCompositeOperation = "lighter";
      const cx = r.left + r.width / 2;
      const cy = (r.top + r.bottom) / 2;
      const top = cy - LINE_UP * H;
      // The points fade out as the real letters come in.
      const fadeOut = 1 - smooth(0.82, 1, form);
      for (const d of dots) {
        // Each point leaves the line at its own moment, the lowest ones first.
        const t = smooth(0, 1, (form - d.s * 0.45) / 0.55);
        // On the line: spread along it from its top down to the heading.
        const sx = cx;
        const sy = top + (cy - top) * (0.15 + 0.85 * d.s);
        const ex = r.left + d.tx;
        const ey = r.top + d.ty;
        // A curve out to one side on the way, so the points stream rather than slide.
        const bx = (sx + ex) / 2 + d.side * r.width * 0.5;
        const by = (sy + ey) / 2;
        const u = 1 - t;
        const x = u * u * sx + 2 * u * t * bx + t * t * ex;
        const y = u * u * sy + 2 * u * t * by + t * t * ey;
        const a = (0.35 + 0.65 * t) * fadeOut;
        ctx.fillStyle = t < 0.98 ? `rgba(110, 200, 255, ${a})` : `rgba(0, 92, 255, ${a})`;
        const s = d.r * (1.4 - 0.4 * t);
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
      ctx.globalCompositeOperation = "source-over";
      drawn = true;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      sample();
      kick();
    });
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", () => {
      box.w = 0;
      kick();
    });
    return () => {
      removeEventListener("scroll", kick);
      cancelAnimationFrame(raf);
      heading.style.removeProperty("--form");
    };
  }, [target]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[5] size-full" />;
}
