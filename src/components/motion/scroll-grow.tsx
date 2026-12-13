"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Sets --g (0..1) on the element while its sticky parent section scrolls through the viewport.
 * CSS (.finale-block) turns --g into scale and content fade. Stays at 1 under reduced motion.
 */
export function ScrollGrow({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const section = el?.closest("section");
    if (!el || !section || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = section.getBoundingClientRect();
      // 0 when the section top enters the bottom of the screen, 1 once it has pinned for half a screen.
      const g = (innerHeight - r.top) / (innerHeight * 1.5);
      el.style.setProperty("--g", String(Math.max(0, Math.min(1, g))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
