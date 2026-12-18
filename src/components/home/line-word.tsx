"use client";

import { useEffect, useRef } from "react";
import { nearScreen, schedule, unschedule } from "@/components/motion/frame";

/** Distance between the filling lines, in CSS pixels per 100px of font size. */
const GAP = 3.4;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * "Why brands" filled by the strand (owner 2026-12-19, point 4): the strands of the page gather
 * into one line that runs down into the middle of the heading (line-renderer.ts). As the heading
 * comes up to the middle of the screen, that line splits into many thin lines that run out to
 * the left and right from where it arrives and fill the letters of the heading's first line row
 * by row (the rows nearest the arrival first); the lines then close up into the solid word and
 * the real text takes over. It sets `--form` (0..1) on the heading, which the strands and
 * globals.css (.line-ink) read. Drawn on a fixed canvas; nothing under reduced motion.
 */
export function LineWord({ target }: { target: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (document.documentElement.dataset.motion !== "on") return;
    const heading = document.getElementById(target);
    const canvas = ref.current;
    if (!heading || !canvas) return;
    const ctx = canvas.getContext("2d")!;
    // The first line's letters as an alpha mask, and a scratch canvas of the same size where the
    // lines are drawn and then cut to the letters. Both at device resolution, with room round the
    // heading's box (the glyphs reach past its tight line box).
    const mask = document.createElement("canvas");
    const scratch = document.createElement("canvas");
    const sc = scratch.getContext("2d")!;
    let box = { w: 0, pad: 0, k: 1, gap: 4, top: 0, bottom: 0, left: 0, right: 0 };
    let raf = 0;
    let drawn = false;

    const sample = () => {
      const r = heading.getBoundingClientRect();
      const span = heading.children[0];
      const text = span?.firstChild;
      if (!r.width || !r.height || !text) return;
      const k = Math.min(2, devicePixelRatio || 1);
      const pad = Math.ceil(r.height * 0.5);
      mask.width = scratch.width = Math.ceil((r.width + pad * 2) * k);
      mask.height = scratch.height = Math.ceil((r.height + pad * 2) * k);
      const o = mask.getContext("2d")!;
      const cs = getComputedStyle(span);
      o.setTransform(k, 0, 0, k, pad * k, pad * k);
      o.fillStyle = "#fff";
      o.textBaseline = "alphabetic";
      o.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      o.letterSpacing = cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing;
      const range = document.createRange();
      range.selectNodeContents(text);
      const q = range.getBoundingClientRect();
      const m = o.measureText(text.textContent ?? "");
      // The glyphs' baseline inside the line box: centre the font's box in it.
      const base = q.top - r.top + (q.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      o.fillText(text.textContent ?? "", q.left - r.left, base);
      box = {
        w: r.width,
        pad,
        k,
        gap: Math.max(2.5, (parseFloat(cs.fontSize) * GAP) / 100),
        // The ink's extent in the heading's box: the rows and line lengths to fill.
        top: base - m.actualBoundingBoxAscent,
        bottom: base + m.actualBoundingBoxDescent,
        left: q.left - r.left,
        right: q.right - r.left,
      };
    };

    // Layout reads in the shared frame's read phase (frame.ts), and nothing at all while the
    // heading is far from the screen.
    let r = heading.getBoundingClientRect();
    let cw = innerWidth;
    let ch = innerHeight;
    let lastForm = "";
    const near = nearScreen(heading, 1, (n) => n && kick());
    const read = () => {
      r = heading.getBoundingClientRect();
      cw = canvas.clientWidth || innerWidth;
      ch = canvas.clientHeight || innerHeight;
    };
    const frame = () => {
      raf = 0;
      const H = innerHeight;
      const mid = (r.top + r.bottom) / 2 / H;
      // 0 while the heading is low on the screen, 1 once it stands in the middle.
      const form = smooth(0, 1, (0.92 - mid) / 0.36);
      const f = form.toFixed(3);
      if (f !== lastForm) heading.style.setProperty("--form", (lastForm = f));
      const show = form > 0 && form < 1 && r.bottom > 0 && r.top < H;
      const dpr = Math.min(2, devicePixelRatio || 1);
      // The canvas's own size (without the scrollbar), so its pixels match the page's (read()).
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }
      if (!show) {
        if (drawn) ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawn = false;
        return;
      }
      if (Math.abs(r.width - box.w) > 2) sample();
      const { pad, k, gap, top, bottom, left, right } = box;

      // The lines, in the heading's box (scratch coordinates: + pad, times k).
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "source-over";
      sc.clearRect(0, 0, scratch.width, scratch.height);
      sc.setTransform(k, 0, 0, k, pad * k, pad * k);
      // Where the strand arrives: the middle of the heading's box (line-renderer.ts, uStop).
      const ax = r.width / 2;
      const ay = r.height / 2;
      const reach = Math.max(ax - left, right - ax) + gap;
      const span = Math.max(1, Math.max(ay - top, bottom - ay));
      const solid = smooth(0.62, 0.86, form);
      const grad = sc.createLinearGradient(left, 0, right, 0);
      grad.addColorStop(0, "#005cff");
      grad.addColorStop(0.5, "#01a2ff");
      grad.addColorStop(1, "#003fd1");
      sc.strokeStyle = grad;
      sc.lineCap = "round";
      // Thin lines with gaps while they run, thickening until they close into the solid word.
      sc.lineWidth = gap * (0.38 + 0.7 * solid);
      sc.beginPath();
      for (let y = top - gap / 2; y <= bottom + gap; y += gap) {
        // Rows near the arrival start first; each row runs out both ways at once.
        const d = Math.min(1, Math.abs(y - ay) / span);
        const run = smooth(0.06 + d * 0.22, 0.5 + d * 0.22, form);
        if (run <= 0) continue;
        const half = reach * run;
        // A gentle sway along the line, so the fill flows like the strands.
        const sway = Math.sin(y * 0.11 + form * 9) * gap * 0.25 * (1 - solid);
        sc.moveTo(ax - half, y + sway);
        sc.quadraticCurveTo(ax, y - sway, ax + half, y + sway);
      }
      sc.stroke();
      // Cut to the letters.
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "destination-in";
      sc.drawImage(mask, 0, 0);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      // The filled word gives way to the real text (globals.css, .line-ink, from --form 0.8).
      ctx.globalAlpha = 1 - smooth(0.9, 1, form);
      ctx.drawImage(scratch, r.left - pad, r.top - pad, scratch.width / k, scratch.height / k);
      ctx.globalAlpha = 1;
      drawn = true;
    };
    const job = { read, write: frame };
    function kick() {
      if (raf || !near.near) return;
      raf = 1;
      schedule(job);
    }
    const resize = () => {
      box.w = 0;
      kick();
    };

    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => {
      sample();
      kick();
    });
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", resize);
    return () => {
      removeEventListener("scroll", kick);
      removeEventListener("resize", resize);
      unschedule(job);
      near.stop();
      heading.style.removeProperty("--form");
    };
  }, [target]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[5] size-full" />;
}
