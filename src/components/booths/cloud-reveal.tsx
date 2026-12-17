"use client";

import { useEffect, useRef } from "react";

/**
 * The photo cloud of /booths (owner request of 2026-12-18): every visit the photos pop up one by
 * one in a new random order. The server renders them hidden in order; after mount each gets its
 * own random moment (--d) and the list is switched on. Without motion everything simply shows.
 */
export function CloudReveal({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const ul = ref.current!;
    const items = [...ul.children] as HTMLElement[];
    for (const li of items) li.style.setProperty("--d", `${(0.15 + Math.random() * 1.6).toFixed(2)}s`);
    const raf = requestAnimationFrame(() => (ul.dataset.shown = ""));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  );
}
