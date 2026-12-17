"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

// One random seed per visit, drawn in the browser only (0 on the server and while hydrating).
let seed = 0;
const visit = {
  subscribe: () => () => {
    seed = 0;
  },
  get: () => (seed ||= 1 + Math.floor(Math.random() * 2147483645)),
  server: () => 0,
};

/** Order of 0..n-1, shuffled (Fisher-Yates) with a small seeded generator, so renders agree. */
function shuffled(n: number, seed: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * Photo wall (owner point 12: the photos appear at random). On every visit it fills its `slots`
 * (one class name per place) with a random choice of `items`, and gives each its own moment and
 * swing (globals.css .photo-card). The server renders the first items in order, and the
 * shuffle happens after hydration, so the markup matches; the movement is CSS driven by `--p`.
 */
export function Scatter({ className, slots, items }: { className?: string; slots: string[]; items: React.ReactNode[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const drawn = useSyncExternalStore(visit.subscribe, visit.get, visit.server);
  const order = useMemo(() => (drawn ? shuffled(items.length, drawn) : items.map((_, i) => i)), [drawn, items]);

  useEffect(() => {
    // Direction away from the middle of the wall, for the break-up at the end (globals.css).
    const box = ref.current!.getBoundingClientRect();
    for (const li of ref.current!.children) {
      const s = (li as HTMLElement).style;
      const r = li.getBoundingClientRect();
      const dx = (r.left + r.width / 2 - (box.left + box.width / 2)) / Math.max(1, box.width / 2);
      const dy = (r.top + r.height / 2 - (box.top + box.height / 2)) / Math.max(1, box.height / 2);
      const len = Math.hypot(dx, dy) || 1;
      s.setProperty("--ox", (dx / len).toFixed(3));
      s.setProperty("--oy", (dy / len).toFixed(3));
      s.setProperty("--sw", `${(140 + Math.random() * 90).toFixed(0)}deg`);
      s.setProperty("--fr", `${(Math.random() * 50 - 25).toFixed(1)}deg`);
      s.setProperty("--t", (Math.random() * 0.4).toFixed(3));
    }
  }, [order]);

  return (
    <ul ref={ref} className={className}>
      {order.slice(0, slots.length).map((item, i) => (
        <li key={item} className={`photo-card ${slots[i]}`}>
          {items[item]}
        </li>
      ))}
    </ul>
  );
}
