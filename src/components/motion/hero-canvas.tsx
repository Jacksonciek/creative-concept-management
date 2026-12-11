"use client";

import { useEffect, useRef } from "react";

// Palette stops from the hero gradient (CLAUDE.md 6.12.1), as RGB.
const BLOBS = [
  { rgb: "0 92 255", r: 0.7, sx: 0.00009, sy: 0.00006, px: 0.68, py: 0.32 },
  { rgb: "1 162 255", r: 0.45, sx: 0.00012, sy: 0.00008, px: 0.3, py: 0.7 },
  { rgb: "110 170 255", r: 0.6, sx: 0.00006, sy: 0.0001, px: 0.5, py: 0.95 },
  { rgb: "153 186 223", r: 0.22, sx: 0.00014, sy: 0.00011, px: 0.78, py: 0.18 },
  { rgb: "0 224 255", r: 0.2, sx: 0.0001, sy: 0.00013, px: 0.2, py: 0.3 },
];
// The canvas is drawn small and upscaled by CSS: soft blobs for very little GPU work.
const SCALE = 0.16;

/**
 * Hero background motion (owner point 12, ref. propagande.studio): a field where soft,
 * grainy light shapes flow slowly and follow the pointer a little. Ours: a low-resolution 2D
 * canvas of drifting blobs in our blues over a static gradient, with grain on top. Paused off-screen and in hidden tabs; not started under reduced motion,
 * Save-Data or without canvas (the static gradient stays). Decorative: aria-hidden.
 */
export function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!canvas || saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = Math.max(32, Math.round(canvas.clientWidth * SCALE));
      h = canvas.height = Math.max(32, Math.round(canvas.clientHeight * SCALE));
    };
    resize();

    // Pointer glow eases toward the pointer (relative coordinates).
    const pointer = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, strength: 0 };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = (e.clientX - rect.left) / rect.width;
      pointer.ty = (e.clientY - rect.top) / rect.height;
      pointer.strength = 1;
    };

    let frame = 0;
    let visible = true;
    const draw = (t: number) => {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const size = Math.max(w, h);
      for (const b of BLOBS) {
        const x = (b.px + Math.sin(t * b.sx) * 0.22) * w;
        const y = (b.py + Math.cos(t * b.sy) * 0.18) * h;
        const r = size * b.r * (0.85 + Math.sin(t * b.sx * 1.7) * 0.15);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgb(${b.rgb} / 0.4)`);
        g.addColorStop(1, `rgb(${b.rgb} / 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      pointer.strength *= 0.995;
      if (pointer.strength > 0.02) {
        const x = pointer.x * w;
        const y = pointer.y * h;
        const g = ctx.createRadialGradient(x, y, 0, x, y, size * 0.22);
        g.addColorStop(0, `rgb(0 224 255 / ${0.35 * pointer.strength})`);
        g.addColorStop(1, "rgb(0 224 255 / 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    };
    const loop = (t: number) => {
      draw(t);
      frame = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      if (visible && document.visibilityState === "visible") frame = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    io.observe(canvas);
    const onVisibility = () => start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    canvas.dataset.running = "";
    start();

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <>
      <canvas ref={ref} aria-hidden className="hero-canvas absolute inset-0 size-full" />
      <div aria-hidden className="grain absolute inset-0" />
    </>
  );
}
