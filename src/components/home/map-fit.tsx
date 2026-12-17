"use client";

import { useEffect, useRef } from "react";

/** Where the office lies on the map plane (share of its width and height), as in globals.css. */
const OFFICE = { x: 0.6016, y: 0.7268 };

/**
 * Measures how large the Medan map must be to fill the screen edge to edge, and how far to move
 * it so it sits in the middle of the screen. The map starts there, seen from straight above, and the
 * stylesheet tilts and zooms it in on the office from these values (`--fit`, `--fit-x`, `--fit-y`
 * on `.map-plane`) as the scene scrolls.
 */
export function MapFit() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const camera = ref.current!.parentElement!;
    const plane = camera.querySelector<HTMLElement>(".map-plane")!;
    const measure = () => {
      const cw = camera.clientWidth;
      const ch = camera.clientHeight;
      const w = plane.offsetWidth;
      const h = plane.offsetHeight;
      if (!w || !h) return;
      // The city fills the whole screen from the start (owner point 9): no empty margins round it.
      const narrow = cw < 768;
      const fit = Math.max(cw / w, ch / h) * 1.04;
      // The office is pinned at (offsetLeft, offsetTop); move the plane's middle to the screen's.
      const x = cw / 2 - plane.offsetLeft - (0.5 - OFFICE.x) * w * fit;
      const y = ch * (narrow ? 0.56 : 0.5) - plane.offsetTop - (0.5 - OFFICE.y) * h * fit;
      plane.style.setProperty("--fit", fit.toFixed(4));
      plane.style.setProperty("--fit-x", `${x.toFixed(1)}px`);
      plane.style.setProperty("--fit-y", `${y.toFixed(1)}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(camera);
    return () => ro.disconnect();
  }, []);

  return <span ref={ref} hidden />;
}
