"use client";

import { useEffect, useRef } from "react";

/**
 * Numbered-content scroll behavior (CLAUDE.md 6.12.7). Mechanic from the reference
 * ("How it works / From first call to launch"): a vertical list of glass rows; the row nearest
 * the middle of the screen lights up, the others dim. Marks that row `data-active`; CSS does
 * the rest. Without JS or with reduced motion every row stays fully visible.
 */
export function StepsSpy({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = ref.current;
    if (!list || document.documentElement.dataset.motion !== "on") return;
    const rows = [...list.querySelectorAll<HTMLElement>("[data-step]")];
    list.dataset.spy = "on";
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            rows.forEach((r) => delete r.dataset.active);
            (e.target as HTMLElement).dataset.active = "";
          }
        }
      },
      // A thin band across the middle of the viewport.
      { rootMargin: "-45% 0px -45% 0px" },
    );
    rows.forEach((r) => io.observe(r));
    return () => {
      io.disconnect();
      delete list.dataset.spy;
    };
  }, []);

  return (
    <ol ref={ref} className={className}>
      {children}
    </ol>
  );
}
