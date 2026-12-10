"use client";

import { useEffect, useRef } from "react";

const MAX_PARTICLES = 160;
const BURSTS = 4;
const COLORS = ["#01a2ff", "#00e0ff", "#005cff", "#f7f9f2"];

type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; decay?: number };
type Rocket = { x: number; y: number; targetY: number; vy: number };

/**
 * Celebratory fireworks (CLAUDE.md 6.12.9). Mechanic from the reference: a rocket climbs
 * from the bottom with a sparkling trail, then bursts. Canvas, capped particle count (trail
 * sparks included), pauses while the tab is hidden, never plays under reduced motion.
 * Decorative: aria-hidden.
 */
export function Fireworks() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      el.width = el.clientWidth * dpr;
      el.height = el.clientHeight * dpr;
    };
    resize();

    const particles: Particle[] = [];
    let burstsLeft = BURSTS;
    let nextBurst = 0;
    let frame = 0;
    let last = performance.now();

    const rockets: Rocket[] = [];
    const launch = () => {
      rockets.push({
        x: el.width * (0.2 + Math.random() * 0.6),
        y: el.height,
        targetY: el.height * (0.2 + Math.random() * 0.3),
        vy: -(9 + Math.random() * 3) * dpr,
      });
    };

    const burst = (cx: number, cy: number) => {
      const count = Math.floor((MAX_PARTICLES * 0.8) / BURSTS);
      for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = (1.5 + Math.random() * 2.5) * dpr;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color: COLORS[i % COLORS.length],
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 16.7;
      last = now;
      if (burstsLeft > 0 && now >= nextBurst) {
        launch();
        burstsLeft--;
        nextBurst = now + 550;
      }
      ctx.clearRect(0, 0, el.width, el.height);
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        r.vy *= 0.985;
        // Trail sparks: short-lived, they fall away behind the rocket.
        if (particles.length < MAX_PARTICLES) {
          particles.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 0.6 * dpr, vy: 0.6 * dpr, life: 0.7, color: "#f7f9f2", decay: 0.04 });
        }
        if (r.y <= r.targetY || r.vy > -2 * dpr) {
          rockets.splice(i, 1);
          burst(r.x, r.y);
        }
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += 0.05 * dpr * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= (p.decay ?? 0.012) * dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 2.5 * dpr, 2.5 * dpr);
      }
      if (particles.length > 0 || rockets.length > 0 || burstsLeft > 0) frame = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState === "visible" && (particles.length > 0 || rockets.length > 0 || burstsLeft > 0)) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 size-full" />;
}
