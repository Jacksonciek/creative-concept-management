"use client";

import { useEffect, useRef } from "react";

/**
 * Flowing blue light strands behind every page (owner point 4, frames ccm-background-line/001-065):
 * a fan of glowing lines curving out of the hero; as the visitor scrolls the bundle drifts across
 * the page, turns and spreads. Scroll progress drives a CSS variable (transform only); each strand
 * also sways slowly on its own. Static under reduced motion.
 */

const STRANDS = 16;

function strandPath(i: number) {
  const k = i / (STRANDS - 1); // 0..1 across the bundle
  const spread = (k - 0.5) * 2; // -1..1
  // All strands pinch near (720, 470) and fan out towards the top right and bottom right.
  return [
    `M ${-80} ${120 + spread * 260}`,
    `C ${380} ${200 + spread * 160}, ${560} ${460 + spread * 30}, ${720} ${470 + spread * 8}`,
    `S ${1150} ${80 + spread * 420}, ${1600} ${-60 + spread * 520}`,
  ].join(" ");
}

export function BackgroundLines() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      el.style.setProperty("--p", String(max > 0 ? Math.min(1, scrollY / max) : 0));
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
    <div ref={root} aria-hidden className="bg-lines pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <svg className="bg-lines-svg absolute left-1/2 top-1/2 h-[130vh] w-[160vw] min-w-[1100px]" viewBox="0 0 1520 940" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bgl-a" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#005cff" stopOpacity="0" />
            <stop offset="0.45" stopColor="#005cff" />
            <stop offset="0.75" stopColor="#01a2ff" />
            <stop offset="1" stopColor="#7cd4ff" stopOpacity="0.2" />
          </linearGradient>
          <linearGradient id="bgl-b" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="0.5" stopColor="#01a2ff" />
            <stop offset="1" stopColor="#a5b4fc" stopOpacity="0.3" />
          </linearGradient>
          <filter id="bgl-glow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {/* Soft halo underneath, crisp strands on top. */}
        <g filter="url(#bgl-glow)" opacity="0.35">
          {Array.from({ length: STRANDS }, (_, i) => (
            <path key={i} d={strandPath(i)} fill="none" stroke="url(#bgl-a)" strokeWidth="6" />
          ))}
        </g>
        {Array.from({ length: STRANDS }, (_, i) => (
          <path
            key={i}
            className="bg-line"
            style={{ ["--i" as string]: i }}
            d={strandPath(i)}
            fill="none"
            stroke={i % 3 === 0 ? "url(#bgl-b)" : "url(#bgl-a)"}
            strokeWidth={i % 4 === 0 ? 1.6 : 0.9}
            strokeLinecap="round"
          />
        ))}
      </svg>
    </div>
  );
}
