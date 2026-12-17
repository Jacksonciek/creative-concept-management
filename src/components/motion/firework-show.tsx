"use client";

import { useEffect, useRef } from "react";

const MAX_STARS = 2600;
const MAX_PAPER = 420;
// Star colours: the palette plus the white and silver of real magnesium stars.
const COLORS = ["#005cff", "#01a2ff", "#00b8ff", "#00e0ff", "#8ecbff", "#ffffff", "#d9e6f2"];
const GRAVITY = 0.045; // px per frame², scaled with the stage height

type Star = {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  drag: number;
  size: number;
  color: string;
  /** Glitters (flickers) as it burns out. */
  glitter: boolean;
  /** Leaves a faint spark trail behind (chrysanthemum, willow). */
  trail: boolean;
  /** Splits into four smaller stars when its life drops below this (crossette); 0 = never. */
  split: number;
  /** Ends with a small white crackle; 0 = no. */
  crackle: number;
};
type Rocket = { x: number; y: number; vx: number; vy: number; color: string; type: ShellType; wobble: number };
type Smoke = { x: number; y: number; r: number; life: number; vx: number; vy: number };
type Paper = { x: number; y: number; vx: number; vy: number; w: number; h: number; spin: number; spinV: number; sway: number; color: string; life: number };
type ShellType = "peony" | "chrysanthemum" | "willow" | "ring" | "crossette" | "crackle";

const SHELLS: ShellType[] = ["peony", "chrysanthemum", "willow", "ring", "crossette", "crackle", "peony", "chrysanthemum"];

/**
 * Fireworks for the track record (owner point 10, frames firework/, ref. colorslagarriga.com).
 * A small physics model: shells climb on a spark tail and burst near their apex as peonies,
 * chrysanthemums, willows, rings, crossettes or crackle, with stars that are white-hot at first,
 * cool into their colour, drag, fall, glitter and leave fading light trails and a little smoke.
 * Paper confetti from both lower corners tumbles down in front. Every burst lights up the heading
 * through `--lit` on the parent. Runs only while on screen; off under reduced motion. Decorative.
 */
export function FireworkShow() {
  const skyRef = useRef<HTMLCanvasElement>(null);
  const paperRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sky = skyRef.current!;
    const paperCanvas = paperRef.current!;
    const host = sky.parentElement!;
    const ctx = sky.getContext("2d");
    const pctx = paperCanvas.getContext("2d");
    if (!ctx || !pctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    let k = 1; // scale of the show against a 900 px tall stage
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      w = sky.clientWidth;
      h = sky.clientHeight;
      k = Math.max(0.55, Math.min(1.3, h / 900));
      for (const [c, x] of [
        [sky, ctx],
        [paperCanvas, pctx],
      ] as const) {
        c.width = w * dpr;
        c.height = h * dpr;
        x.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();

    const stars: Star[] = [];
    const rockets: Rocket[] = [];
    const smoke: Smoke[] = [];
    const paper: Paper[] = [];
    const flashes: { x: number; y: number; life: number; color: string; r: number }[] = [];
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    let lit = 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    let nextShell = 0;
    let nextCannon = 0;

    const star = (s: Partial<Star> & { x: number; y: number; vx: number; vy: number }) => {
      if (stars.length >= MAX_STARS) return;
      stars.push({ px: s.x, py: s.y, life: 1, decay: 0.012, drag: 0.982, size: 2, color: "#ffffff", glitter: false, trail: false, split: 0, crackle: 0, ...s });
    };

    const launch = () => {
      const type = pick(SHELLS);
      const x = w * rnd(0.14, 0.86);
      // Climb to 18-45 % from the top: v² = 2 g d.
      const apex = h * rnd(0.18, 0.45);
      const vy = -Math.sqrt(2 * GRAVITY * k * (h - apex));
      rockets.push({ x, y: h + 8, vx: rnd(-0.5, 0.5) * k, vy, color: pick(COLORS.slice(0, 5)), type, wobble: rnd(0, 6) });
    };

    const burst = (r: Rocket) => {
      const base = k * rnd(5.2, 7);
      const color = r.color;
      const second = Math.random() < 0.35 ? pick(COLORS) : color;
      const n = r.type === "willow" ? 110 : r.type === "ring" ? 70 : 150;
      const tilt = rnd(0, Math.PI);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd(-0.03, 0.03);
        let vx: number;
        let vy: number;
        if (r.type === "ring") {
          // A flat ring seen at an angle.
          vx = Math.cos(a) * base * 1.05;
          vy = Math.sin(a) * base * 1.05 * Math.cos(tilt);
        } else {
          // Stars spread over a sphere, projected onto the screen.
          const u = rnd(-1, 1);
          const s = Math.sqrt(1 - u * u);
          const speed = base * rnd(0.88, 1.06);
          vx = Math.cos(a) * s * speed;
          vy = u * speed;
        }
        const c = i % 2 ? color : second;
        if (r.type === "willow") {
          star({ x: r.x, y: r.y, vx: vx * 0.7, vy: vy * 0.7, decay: rnd(0.0045, 0.0065), drag: 0.955, size: 1.6, color: "#cfe6ff", trail: true, glitter: true });
        } else {
          star({
            x: r.x,
            y: r.y,
            vx,
            vy,
            decay: rnd(0.009, 0.014),
            drag: 0.975,
            size: rnd(1.8, 2.6) * k,
            color: c,
            trail: r.type === "chrysanthemum",
            glitter: r.type !== "ring" && Math.random() < 0.5,
            split: r.type === "crossette" ? rnd(0.45, 0.6) : 0,
            crackle: r.type === "crackle" ? rnd(0.12, 0.3) : 0,
          });
        }
      }
      flashes.push({ x: r.x, y: r.y, life: 1, color, r: h * 0.5 * k });
      for (let i = 0; i < 3; i++) smoke.push({ x: r.x + rnd(-30, 30), y: r.y + rnd(-30, 30), r: rnd(40, 90) * k, life: 1, vx: rnd(-0.15, 0.15), vy: rnd(-0.1, 0.05) });
      lit = 1;
    };

    const cannon = (side: -1 | 1) => {
      for (let i = 0; i < 90 && paper.length < MAX_PAPER; i++) {
        const angle = -Math.PI / 2 + side * -rnd(0.25, 0.75);
        const v = h * rnd(0.013, 0.024);
        paper.push({
          x: side < 0 ? -8 : w + 8,
          y: h * 0.92,
          vx: Math.abs(Math.cos(angle)) * v * -side,
          vy: Math.sin(angle) * v,
          w: rnd(5, 9) * k,
          h: rnd(8, 14) * k,
          spin: rnd(0, 6),
          spinV: rnd(0.08, 0.22),
          sway: rnd(0, 6),
          color: pick(COLORS),
          life: 1,
        });
      }
    };

    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min(2.5, (now - last) / 16.7);
      last = now;
      if (now > nextShell) {
        launch();
        // Sometimes a quick salvo of two or three.
        nextShell = now + (Math.random() < 0.3 ? rnd(120, 260) : rnd(650, 1300));
      }
      if (now > nextCannon) {
        cannon(-1);
        cannon(1);
        nextCannon = now + 5200;
      }

      // Fade what was drawn before, so every moving light leaves a soft trail.
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, 0.2 * dt)})`;
      ctx.fillRect(0, 0, w, h);

      // Smoke: faint blue-grey puffs that drift and thin out.
      ctx.globalCompositeOperation = "source-over";
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.life -= 0.006 * dt;
        if (s.life <= 0) {
          smoke.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.r += 0.25 * dt;
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, `rgba(110,140,180,${0.018 * s.life})`);
        g.addColorStop(1, "rgba(120,150,190,0)");
        ctx.fillStyle = g;
        ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life -= 0.06 * dt;
        if (f.life <= 0) {
          flashes.splice(i, 1);
          continue;
        }
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255,255,255,${0.5 * f.life * f.life})`);
        g.addColorStop(0.15, f.color + Math.round(90 * f.life).toString(16).padStart(2, "0"));
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.wobble += 0.3 * dt;
        r.x += (r.vx + Math.sin(r.wobble) * 0.25) * dt;
        r.y += r.vy * dt;
        r.vy += GRAVITY * k * dt;
        // The spark tail of the lift charge.
        for (let j = 0; j < 2; j++) {
          star({ x: r.x, y: r.y, vx: rnd(-0.5, 0.5), vy: rnd(0.4, 1.6), decay: rnd(0.035, 0.06), drag: 0.95, size: 1.3, color: "#ffd9a8", glitter: true });
        }
        if (r.vy >= -0.6 * k) {
          rockets.splice(i, 1);
          burst(r);
        }
      }

      ctx.lineCap = "round";
      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.px = s.x;
        s.py = s.y;
        const d = Math.pow(s.drag, dt);
        s.vx *= d;
        s.vy = s.vy * d + GRAVITY * k * dt * (s.trail && s.decay < 0.007 ? 0.6 : 1);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.split && s.life < s.split) {
          for (let q = 0; q < 4; q++) {
            const a = (q / 4) * Math.PI * 2 + 0.6;
            star({ x: s.x, y: s.y, vx: Math.cos(a) * 1.8 * k, vy: Math.sin(a) * 1.8 * k, decay: 0.03, drag: 0.96, size: s.size * 0.7, color: s.color, glitter: true });
          }
          s.life = 0;
        }
        if (s.crackle && s.life < s.crackle) {
          for (let q = 0; q < 3; q++) star({ x: s.x, y: s.y, vx: rnd(-1.2, 1.2) * k, vy: rnd(-1.2, 1.2) * k, decay: rnd(0.08, 0.14), drag: 0.9, size: 1.6, color: "#ffffff" });
          s.crackle = 0;
          s.life = 0;
        }
        if (s.life <= 0) {
          stars.splice(i, 1);
          continue;
        }
        if (s.trail && Math.random() < 0.3 * dt) {
          star({ x: s.x, y: s.y, vx: s.vx * 0.1, vy: s.vy * 0.1, decay: rnd(0.04, 0.07), drag: 0.9, size: s.size * 0.6, color: s.color === "#ffffff" ? "#cfe6ff" : s.color });
        }
        // White-hot when fresh, then its own colour; glitter flickers at the end.
        let alpha = Math.min(1, s.life * 1.6);
        if (s.glitter && s.life < 0.5) alpha *= Math.random() < 0.45 ? 1 : 0.1;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = s.life > 0.88 ? "#ffffff" : s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x + 0.01, s.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // Paper confetti: a flat piece turning over and swaying in the air.
      pctx.clearRect(0, 0, w, h);
      for (let i = paper.length - 1; i >= 0; i--) {
        const p = paper[i];
        p.vx *= Math.pow(0.97, dt);
        p.vy = p.vy * Math.pow(0.97, dt) + 0.06 * k * dt;
        if (p.vy > 1.6 * k) p.vy = 1.6 * k;
        p.sway += 0.05 * dt;
        p.spin += p.spinV * dt;
        p.x += (p.vx + Math.sin(p.sway) * 0.6) * dt;
        p.y += p.vy * dt;
        if (p.y > h + 20) p.life = 0;
        if (p.life <= 0) {
          paper.splice(i, 1);
          continue;
        }
        const flip = Math.cos(p.spin);
        pctx.save();
        pctx.translate(p.x, p.y);
        pctx.rotate(p.sway * 0.6);
        pctx.scale(1, flip);
        pctx.fillStyle = p.color;
        pctx.globalAlpha = 0.6 + 0.4 * Math.abs(flip);
        pctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        pctx.restore();
      }

      lit = Math.max(0, lit - 0.02 * dt);
      host.style.setProperty("--lit", (0.35 + 0.65 * lit).toFixed(3));
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        kick();
      },
      { threshold: 0.35 },
    );
    io.observe(sky);
    addEventListener("resize", resize);
    document.addEventListener("visibilitychange", kick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  return (
    <>
      <canvas ref={skyRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      <canvas ref={paperRef} aria-hidden className="pointer-events-none absolute inset-0 z-[1] size-full" />
    </>
  );
}
