"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * One observer for every `[data-reveal]` element (scroll reveals 6.12.4, photo reveal 6.12.5,
 * address pointer 6.12.9). Server components opt in with an attribute; CSS does the motion.
 */
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    if (document.documentElement.dataset.motion !== "on") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.revealed = "";
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not([data-revealed])").forEach((el) => io.observe(el));
    // Streamed or client-rendered content can arrive after the first scan.
    const mo = new MutationObserver(scan);
    // Page segments can hydrate after this effect runs. Marking their elements before then
    // makes React report a hydration mismatch, so start once the page has loaded and is idle.
    const start = () => {
      scan();
      mo.observe(document.body, { childList: true, subtree: true });
    };
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 120));
    let handle: number | undefined;
    const onLoad = () => (handle = idle(start, { timeout: 600 }));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      if (handle !== undefined) (window.cancelIdleCallback ?? window.clearTimeout)(handle);
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
