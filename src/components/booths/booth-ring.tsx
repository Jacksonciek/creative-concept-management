"use client";

import { useEffect, useRef } from "react";

/** Seconds for one idle turn of the ring. */
const TURN_S = 45;
/** Perspective distance of the ring, in px. */
const PERSPECTIVE = 1400;
/** The ring is tipped towards the camera, so its far half passes above the title. */
const TILT = (-20 * Math.PI) / 180;
/** How many of the first booths fly out of the ring into the list. */
const FLYERS = 2;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (deg: number) => (deg * Math.PI) / 180;

/**
 * The photo ring of /booths (owner 2026-12-19, ref. weflash.studio/projekte, studied scroll by
 * scroll): the title stands in a slowly turning ring of booth photos that pop up one by one in a
 * random order. Scrolling spins the ring on until the first two booths, which are part of it, come
 * round to the front below the title; the other photos and the title sink into the dark; those
 * two grow, straighten and land exactly on the first two places of the two-column list
 * (`[data-booth-slot]`), which then takes over. Every card is placed here in screen space (a
 * perspective projection of the ring), so the flying cards can blend from their place on the
 * ring to their place in the list. Under reduced motion the ring stands still and the list shows
 * as it is.
 *
 * Each `li` child carries `data-a` (angle on the ring, deg), `data-y` (height, -1..1), `data-w`
 * (size) and `data-tilt` (deg); the scene is the closest `.scene`.
 */
export function BoothRing({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = ref.current!;
    const scene = ul.closest<HTMLElement>(".scene");
    const items = [...ul.children] as HTMLElement[];
    if (!scene || !items.length) return;
    const still = document.documentElement.dataset.motion !== "on";
    const cards = items.map((li) => ({
      li,
      a: Number(li.dataset.a),
      y: Number(li.dataset.y),
      w: Number(li.dataset.w),
      tilt: Number(li.dataset.tilt),
      // Each visit the photos pop up in a new random order.
      d: 0.15 + Math.random() * 1.6,
    }));
    const slots = [...document.querySelectorAll<HTMLElement>("[data-booth-slot]")];
    const landers = slots.map((s) => s.closest("li") as HTMLElement | null);
    const start = performance.now();
    let raf = 0;
    let visible = true;
    // Ring angle (deg): idle turn, then on scroll a spin to the angle where the flyers face us.
    let offset = 0; // idle angle = offset + time * rate
    let lock: { from: number; to: number } | null = null;
    let p = 0;
    // The flyers' pair faces the camera when the ring stands at this angle (mod 360).
    const pair = cards.slice(0, FLYERS).reduce((s, c) => s + c.a, 0) / Math.min(FLYERS, cards.length);

    const frame = (now: number) => {
      raf = 0;
      const t = (now - start) / 1000;
      const W = ul.clientWidth || innerWidth;
      const H = ul.clientHeight || innerHeight;
      const len = Math.max(1, scene.offsetHeight - innerHeight);
      const raw = still ? 0 : clamp01(-scene.getBoundingClientRect().top / len);
      p += Math.abs(raw - p) < 0.0005 ? raw - p : (raw - p) * 0.2;

      const idle = offset + (still ? 0 : (t * 360) / TURN_S);
      let ring = idle;
      if (p > 0.0005) {
        if (!lock) {
          // Spin forward at least half a turn to where the pair faces the camera.
          let to = -pair;
          while (to < idle + 180) to += 360;
          lock = { from: idle, to };
        }
        ring = mix(lock.from, lock.to, ease(smooth(0, 0.62, p)));
      } else if (lock) {
        // Back at the top: carry on turning from where the ring is.
        offset += lock.from - idle;
        ring = lock.from;
        lock = null;
      }

      const r = Math.min(544, Math.max(208, W * 0.36));
      const base = Math.min(184, Math.max(88, W * 0.1));
      const lift = Math.min(H * 0.09, 80);
      const land = ease(smooth(0.5, 1, p));
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const cw = base * c.w;
        const th = rad(c.a + ring);
        const x3 = r * Math.sin(th);
        const z3 = r * Math.cos(th);
        const y3 = c.y * lift;
        const y1 = y3 * Math.cos(TILT) - z3 * Math.sin(TILT);
        const z1 = y3 * Math.sin(TILT) + z3 * Math.cos(TILT);
        const s = PERSPECTIVE / (PERSPECTIVE - z1);
        let cx = W / 2 + x3 * s;
        let cy = H / 2 + y1 * s;
        let scale = s;
        let tilt = c.tilt;
        const appear = still ? 1 : smooth(c.d, c.d + 0.7, t);
        // Far side darker, like the reference.
        let light = 0.45 + 0.55 * clamp01((z1 / r + 1) / 2);
        let alpha = appear * (1 - smooth(0.28, 0.6, p));
        let z = Math.round(z1 + 2000);
        const slot = i < FLYERS ? slots[i] : undefined;
        if (slot && !still) {
          // A flyer: from its place on the ring to its place in the list.
          const q = slot.getBoundingClientRect();
          const box = ul.getBoundingClientRect();
          cx = mix(cx, q.left - box.left + q.width / 2, land);
          cy = mix(cy, q.top - box.top + q.height / 2, land);
          scale = mix(s, q.width / cw, land);
          tilt = mix(c.tilt, 0, land);
          light = mix(light, 1, smooth(0.2, 0.6, p));
          alpha = appear + (1 - appear) * smooth(0, 0.3, p);
          z = 9000 + i;
          // Landed: the list's own card takes over.
          const done = land >= 0.999;
          alpha = done ? 0 : alpha;
          const li = landers[i];
          if (li) li.style.opacity = String(smooth(0.94, 1, land));
        }
        const pop = 0.55 + 0.45 * appear;
        const el = c.li.style;
        el.width = `${cw}px`;
        el.transform = `translate3d(${(cx - cw / 2).toFixed(1)}px, ${(cy - (cw * 11) / 32).toFixed(1)}px, 0) scale(${(scale * pop).toFixed(4)}) perspective(900px) rotateY(${tilt.toFixed(2)}deg)`;
        el.opacity = alpha.toFixed(3);
        el.filter = appear < 1 ? `blur(${((1 - appear) * 10).toFixed(1)}px) brightness(${light.toFixed(3)})` : `brightness(${light.toFixed(3)})`;
        el.zIndex = String(z);
        el.visibility = alpha < 0.002 ? "hidden" : "visible";
      }
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(scene);
    ul.dataset.ready = "";
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    document.addEventListener("visibilitychange", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      document.removeEventListener("visibilitychange", kick);
      for (const li of landers) if (li) li.style.opacity = "";
    };
  }, []);

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
