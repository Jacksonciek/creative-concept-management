"use client";

import { useEffect } from "react";

/**
 * Liquid glass lensing (CLAUDE.md 6.12.3). Mechanic seen on awmedia.marketing: the glass bends
 * what is behind it near its edges, like a thick pane. Ours: an SVG displacement filter whose
 * map is a soft radial ramp, used through `backdrop-filter: url(#liquid-lens)` on `.glass-lens`.
 * Only Chromium supports SVG filters in backdrop-filter, so the flag is set there only; other
 * browsers keep the plain blur. Off under reduced transparency.
 */
export function LiquidGlassDefs() {
  useEffect(() => {
    const isChromium = "chrome" in window && /Chrome\//.test(navigator.userAgent);
    const reduced = matchMedia("(prefers-reduced-transparency: reduce)").matches;
    if (isChromium && !reduced) document.documentElement.dataset.lens = "on";
  }, []);

  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <filter id="liquid-lens" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage
          result="map"
          preserveAspectRatio="none"
          href={`data:image/svg+xml,${encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60"><defs><radialGradient id="g" cx="50%" cy="50%" r="75%"><stop offset="55%" stop-color="rgb(128,128,128)"/><stop offset="100%" stop-color="rgb(255,40,128)"/></radialGradient></defs><rect width="200" height="60" fill="url(#g)"/></svg>`,
          )}`}
        />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="22" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
