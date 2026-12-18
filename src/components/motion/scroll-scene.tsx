"use client";

import { useEffect, useRef } from "react";
import { nearScreen, schedule, unschedule } from "./frame";

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Calls `update` on every scroll-smoothed frame while `el` is near the screen. Reading the
 * progress and writing the update happen in the shared frame's read and write phases (frame.ts).
 */
export function follow(el: HTMLElement, progress: () => number, update: (p: number) => void) {
  let shown = progress();
  let to = shown;
  let queued = false;
  const near = nearScreen(el, 1, (n) => n && kick());
  const job = {
    read: () => {
      to = progress();
    },
    write: () => {
      queued = false;
      const next = Math.abs(to - shown) < 0.0004 ? to : shown + (to - shown) * 0.14;
      if (next === shown) return;
      shown = next;
      update(shown);
      if (shown !== to) kick();
    },
  };
  function kick() {
    if (queued || !near.near) return;
    queued = true;
    schedule(job);
  }
  update(shown);
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);
  return () => {
    unschedule(job);
    near.stop();
    removeEventListener("scroll", kick);
    removeEventListener("resize", kick);
  };
}

const motionOn = () => document.documentElement.dataset.motion === "on";

/**
 * A pinned part of the page: the outer element is `screens` tall, the inner one sticks to the
 * screen, and its scroll progress drives the CSS variable `--p` (0..1, smoothed), from which the
 * stylesheet derives every movement (globals.css, "Scroll scenes"). Without JS or with reduced
 * motion nothing is pinned and `--p` stays 1, the final state.
 */
export function ScrollScene({
  screens,
  className = "",
  innerClassName = "",
  children,
  ...rest
}: { screens: number; innerClassName?: string } & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (!motionOn()) return;
    const progress = () => clamp01(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));
    return follow(el, progress, (p) => el.style.setProperty("--p", p.toFixed(4)));
  }, []);

  return (
    <section ref={ref} {...rest} className={`scene relative ${className}`} style={{ ["--screens" as string]: screens }}>
      <div className={`scene-stage ${innerClassName}`}>{children}</div>
    </section>
  );
}

/**
 * A sticky panel beside a list of steps (`[data-step-item]`). The step nearest the middle of the
 * screen gets `data-active`; the host gets `--at` (position in steps, e.g. 1.4) and `data-step`,
 * and every `[data-scene]` inside gets `--s` (0..1, how far its own step has been read).
 */
export function StickySteps({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (!motionOn()) return;
    const items = [...el.querySelectorAll<HTMLElement>("[data-step-item]")];
    const scenes = [...el.querySelectorAll<HTMLElement>("[data-scene]")];
    if (!items.length) return;
    el.dataset.spy = "on";
    const progress = () => {
      const mid = innerHeight * 0.55;
      for (let i = items.length - 1; i >= 0; i--) {
        const r = items[i].getBoundingClientRect();
        if (r.top <= mid) return Math.min(items.length - 0.001, i + clamp01((mid - r.top) / r.height));
      }
      return 0;
    };
    return follow(el, progress, (at) => {
      const now = Math.min(items.length - 1, Math.floor(at));
      el.style.setProperty("--at", at.toFixed(4));
      el.style.setProperty("--now", String(now));
      items.forEach((it, i) => it.toggleAttribute("data-active", i === now));
      scenes.forEach((s, i) => {
        s.toggleAttribute("data-active", i === now);
        s.style.setProperty("--s", clamp01((at - i) * 1.5).toFixed(4));
      });
    });
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
