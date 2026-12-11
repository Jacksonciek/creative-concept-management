"use client";

import { useEffect, useRef } from "react";

/**
 * Pinned section whose cards land one by one as you scroll (owner point 6, ref. freeagency.ai:
 * the section sticks to the viewport and empty card slots fill in sequence with scroll
 * progress). The outer element is taller than the viewport; the inner one is sticky. Each card
 * (`.stack-card`) gets `data-on` once progress passes its slot. Under reduced motion or
 * without JS the cards are simply shown (the section is not pinned).
 */
export function StackCards({ children, count, className }: { children: React.ReactNode; count: number; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = outer.current;
    if (!el || document.documentElement.dataset.motion !== "on") return;
    el.dataset.pinned = "";
    const cards = [...el.querySelectorAll<HTMLElement>(".stack-card")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 1;
      cards.forEach((c, i) => {
        if (progress >= (i + 0.35) / (cards.length + 0.5)) c.dataset.on = "";
        else delete c.dataset.on;
      });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      delete el.dataset.pinned;
    };
  }, []);

  return (
    <div
      ref={outer}
      className={`group/stack data-[pinned]:h-[var(--stack-h)] ${className ?? ""}`}
      style={{ ["--stack-h" as string]: `${100 + count * 45}vh` }}
    >
      <div className="group-data-[pinned]/stack:sticky group-data-[pinned]/stack:top-0 group-data-[pinned]/stack:flex group-data-[pinned]/stack:min-h-dvh group-data-[pinned]/stack:items-center">
        {children}
      </div>
    </div>
  );
}
