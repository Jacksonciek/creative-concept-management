"use client";

import Image from "next/image";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { wedgePolygon } from "@/lib/motion-geometry";

export type DialEvent = {
  id: string;
  href: string;
  title: string;
  /** Short ring label, e.g. "2024 · Medan". */
  label: string;
  meta: string;
  phaseLabel: string;
  cover: { url: string; alt: string } | null;
};

const TICKS = 120;
const GAP_DEG = 0.8;


/**
 * Events showcase dial (CLAUDE.md 6.12.6). Mechanic from the reference: a pinned full-screen
 * dial (title in a centre circle, a ring of ticks); scrolling moves a marker round the ring
 * and fans out one wedge per work, each labelled on the ring. Ours shows the EO's events:
 * each wedge is a link with the event cover; the centre names the event the marker last
 * passed. Desktop only (EventsShowcase shows cards on small screens). Under reduced motion
 * the dial is not pinned and every wedge is shown.
 */
export function EventsDial({ events, heading }: { events: DialEvent[]; heading: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const n = events.length;
  const span = 360 / n;
  const [shown, setShown] = useState(reduce ? n : 0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const markerRotate = useTransform(scrollYProgress, (p) => `rotate(${Math.min(1, p / 0.9) * 360}deg)`);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce) return;
    // The marker finishes the circle at 90% of the scroll; the rest is a short hold.
    setShown(Math.min(n, Math.floor((Math.min(1, p / 0.9) * 360) / span + 0.5)));
  });
  const active = events[Math.max(0, (reduce ? n : shown) - 1)];
  const visible = reduce ? n : shown;

  return (
    <div ref={ref} className="relative" style={{ height: reduce ? "100svh" : `${100 + n * 45}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* Square stage larger than the viewport so wedge angles are true; clipped by the sticky box. */}
        <div className="absolute left-1/2 top-1/2 aspect-square w-[max(150vw,150svh)] -translate-x-1/2 -translate-y-1/2">
          {events.map((e, i) => {
            const on = i < visible;
            return (
              <Link
                key={e.id}
                href={e.href}
                aria-label={`${e.title}, ${e.meta}`}
                data-on={on || undefined}
                className="dial-wedge group absolute inset-0 focus-visible:outline-none"
                style={{ clipPath: wedgePolygon(i * span + GAP_DEG / 2, (i + 1) * span - GAP_DEG / 2) }}
                tabIndex={on ? 0 : -1}
              >
                <span className="absolute inset-0" style={{ backgroundImage: "var(--gradient-section-alt)" }} />
                {e.cover && (
                  <Image src={e.cover.url} alt="" fill sizes="70vw" className="object-cover" loading="lazy" />
                )}
                <span className="dial-wedge-shade absolute inset-0 bg-canvas" />
              </Link>
            );
          })}
        </div>

        {/* Centre: ring, ticks, marker, labels, caption. Decorative except the caption. */}
        <div className="absolute left-1/2 top-1/2 size-(--dial) -translate-x-1/2 -translate-y-1/2 [--dial:min(64svh,40rem)]">
          <div className="absolute inset-[10%] rounded-full bg-canvas shadow-[0_0_80px_rgb(2_12_19/0.9)]" />
          <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 size-full">
            {Array.from({ length: TICKS }, (_, i) => {
              const a = (i / TICKS) * 2 * Math.PI;
              const long = i % 10 === 0;
              const r0 = long ? 80 : 82;
              return (
                <line
                  key={i}
                  x1={100 + Math.sin(a) * r0}
                  y1={100 - Math.cos(a) * r0}
                  x2={100 + Math.sin(a) * 85}
                  y2={100 - Math.cos(a) * 85}
                  stroke="currentColor"
                  strokeWidth={long ? 0.6 : 0.3}
                  className={long ? "text-white/50" : "text-white/20"}
                />
              );
            })}
          </svg>
          {events.map((e, i) => {
            const mid = i * span + span / 2;
            const flip = mid > 90 && mid < 270;
            return (
              <span
                key={e.id}
                aria-hidden
                data-on={i < visible || undefined}
                className="dial-label absolute left-1/2 top-1/2 whitespace-nowrap text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-text-strong"
                // Tangent to the ring, just outside the ticks; the lower half is turned upright.
                style={{ transform: `translate(-50%, -50%) rotate(${mid}deg) translateY(calc(var(--dial) * -0.47))${flip ? " rotate(180deg)" : ""}` }}
              >
                {e.label}
              </span>
            );
          })}
          <motion.div aria-hidden className="absolute inset-0" style={{ transform: reduce ? "rotate(360deg)" : markerRotate }}>
            <span className="absolute left-1/2 top-[7.5%] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]" />
          </motion.div>

          <div className="absolute inset-[20%] flex flex-col items-center justify-center text-center">
            {visible === 0 || !active ? (
              <p className="text-2xl font-semibold tracking-tight text-text-strong text-balance">{heading}</p>
            ) : (
              <>
                <p className="text-xs font-medium uppercase tracking-widest text-accent">{active.phaseLabel}</p>
                <p className="mt-2 text-xl font-semibold tracking-tight text-text-strong text-balance lg:text-2xl">{active.title}</p>
                <p className="mt-2 text-sm text-muted">{active.meta}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
