"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { FLOW_GUTTER as GUTTER, flowPath } from "@/lib/motion-geometry";

const NODE_OFFSET = 14; // px from the top of an item to its node (dot centre)


/**
 * Services flow line (CLAUDE.md 6.12.8): a line linking the service items that draws as the
 * visitor scrolls. The bright copy of the path is uncovered with clip-path (no stroke
 * animation, per the 6.12 rules); dots light up as the line reaches them. Straight on
 * mobile, drawn in full under reduced motion.
 */
export function FlowLine({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [geo, setGeo] = useState<{ height: number; nodes: number[]; amp: number } | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const clipPath = useTransform(scrollYProgress, (p) => `inset(0 0 ${(1 - p) * 100}% 0)`);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const items = [...el.querySelectorAll<HTMLElement>("[data-flow-item]")];
      setGeo({
        height: el.offsetHeight,
        nodes: items.map((i) => i.offsetTop + NODE_OFFSET),
        amp: window.innerWidth < 640 ? 0 : 18,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const light = (p: number) => {
    const el = ref.current;
    if (!el || !geo) return;
    el.querySelectorAll<HTMLElement>("[data-flow-item]").forEach((item, i) => {
      if (reduce || p * geo.height >= geo.nodes[i] - 4) item.dataset.lit = "";
      else delete item.dataset.lit;
    });
  };
  useMotionValueEvent(scrollYProgress, "change", light);
  useEffect(() => light(reduce ? 1 : scrollYProgress.get()));

  const d = geo ? flowPath(geo.nodes, geo.height, geo.amp) : "";
  const svg = (className: string) => (
    <svg width={GUTTER} height={geo?.height ?? 0} viewBox={`0 0 ${GUTTER} ${geo?.height ?? 0}`} className={className}>
      <path d={d} fill="none" strokeWidth="2" stroke="currentColor" />
    </svg>
  );

  return (
    <div ref={ref} className="relative pl-14">
      {geo && (
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0" style={{ width: GUTTER }}>
          {svg("absolute inset-0 text-white/10")}
          <motion.div className="absolute inset-0 text-accent" style={{ clipPath: reduce ? "none" : clipPath }}>
            {svg("drop-shadow-[0_0_6px_rgb(1_162_255/0.7)]")}
          </motion.div>
        </div>
      )}
      {children}
    </div>
  );
}
