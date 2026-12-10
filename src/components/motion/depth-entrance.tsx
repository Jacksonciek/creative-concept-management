"use client";

import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";

export type DepthTile = { src: string; alt: string; width: number; height: number };

// Where tiles sit round the heading (percent of the stage), and how far out they drift.
const SPOTS = [
  { x: 18, y: 24 },
  { x: 78, y: 20 },
  { x: 86, y: 62 },
  { x: 14, y: 70 },
  { x: 62, y: 82 },
  { x: 36, y: 14 },
  { x: 30, y: 86 },
  { x: 70, y: 40 },
];

/**
 * Section entrance before the partner rows (CLAUDE.md 6.12.10). Mechanic from the reference
 * ("Copes i bon rotllo"): a pinned, centred headline while small pictures float round it at
 * different depths and drift outward, growing, as the visitor scrolls, as if flying past
 * them. Ours floats partner logos. Without tiles, or under reduced motion, only the heading
 * renders (no pin).
 */
export function DepthEntrance({ tiles, children }: { tiles: DepthTile[]; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const used = tiles.slice(0, SPOTS.length);
  if (reduce || used.length === 0) return <div className="py-8">{children}</div>;
  return <PinnedStage tiles={used}>{children}</PinnedStage>;
}

// Separate component so useScroll only runs when its target element is rendered.
function PinnedStage({ tiles, children }: { tiles: DepthTile[]; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <div ref={ref} className="relative h-[200svh]">
      <div className="sticky top-0 flex h-svh items-center justify-center overflow-hidden">
        {tiles.map((tile, i) => (
          <Tile key={tile.src} tile={tile} spot={SPOTS[i]} index={i} progress={scrollYProgress} />
        ))}
        <div className="relative z-10 px-6 text-center">{children}</div>
      </div>
    </div>
  );
}

function Tile({ tile, spot, index, progress }: { tile: DepthTile; spot: { x: number; y: number }; index: number; progress: MotionValue<number> }) {
  // Each tile starts a little later (depth), comes forward and drifts away from the centre.
  const start = (index % 4) * 0.08;
  const scale = useTransform(progress, [start, 1], [0.35, 1.6]);
  const opacity = useTransform(progress, [start, start + 0.15, 0.85, 1], [0, 1, 1, 0]);
  const x = useTransform(progress, [start, 1], ["0%", `${(spot.x - 50) * 1.2}%`]);
  const y = useTransform(progress, [start, 1], ["0%", `${(spot.y - 50) * 1.2}%`]);
  return (
    <div aria-hidden className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
      <motion.div className="w-28 rounded-xl border border-border bg-surface/80 p-4" style={{ x, y, scale, opacity }}>
        <Image src={tile.src} alt="" width={tile.width} height={tile.height} className="h-8 w-auto" />
      </motion.div>
    </div>
  );
}
