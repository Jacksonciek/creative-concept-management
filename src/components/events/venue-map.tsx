const W = 400;
const H = 260;
const CX = W / 2;
const CY = H / 2;

/** Small deterministic PRNG so the same venue always gets the same streets. */
function rng(seed: number) {
  let s = Math.abs(Math.floor(seed * 1e6)) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function streets(seed: number) {
  const r = rng(seed);
  const lines: string[] = [];
  for (let x = -40; x < W + 40; x += 22 + r() * 26) {
    const tilt = (r() - 0.5) * 60;
    lines.push(`M ${x} 0 L ${x + tilt} ${H}`);
  }
  for (let y = -20; y < H + 20; y += 18 + r() * 24) {
    const tilt = (r() - 0.5) * 40;
    lines.push(`M 0 ${y} L ${W} ${y + tilt}`);
  }
  return lines.join(" ");
}

// Three access routes converging on the venue (stylised, not geographic).
const ROUTES = [
  { key: "w", d: `M 0 ${CY + 40} L 90 ${CY + 40} L 120 ${CY + 8} L ${CX - 40} ${CY + 8} L ${CX} ${CY}` },
  { key: "s", d: `M ${CX + 30} ${H} L ${CX + 30} ${CY + 70} L ${CX + 8} ${CY + 46} L ${CX + 8} ${CY + 16} L ${CX} ${CY}` },
  { key: "e", d: `M ${W} ${CY - 60} L ${W - 80} ${CY - 60} L ${W - 110} ${CY - 20} L ${CX + 36} ${CY - 20} L ${CX} ${CY}` },
];

/**
 * Animated address pointer (CLAUDE.md 6.12.9). Mechanic from the reference: a dark line map
 * where glowing routes run in from the edges toward the venue, which ends in a glowing pin
 * next to the address and a map link. Ours: a stylised SVG (no map tiles, no embed) whose
 * routes are uncovered with clip-path when the card enters the viewport, then the pin drops
 * and pulses. Shown only when the venue has coordinates; the static final state shows under
 * reduced motion. Decorative: the address itself is text in the card.
 */
export function VenueMap({ lat, lng }: { lat: number; lng: number }) {
  return (
    <div data-reveal="map" aria-hidden className="venue-map relative -mx-6 -mt-6 mb-6 overflow-hidden rounded-t-2xl bg-canvas" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full text-white/10">
        <defs>
          {/* Shared by the route layers below (accent gradient tokens, 6.12.1). */}
          <linearGradient id="venue-route-gradient" x1="0" x2="1">
            <stop offset="0" stopColor="#005cff" />
            <stop offset="1" stopColor="#00e0ff" />
          </linearGradient>
        </defs>
        <path d={streets(lat * 31 + lng)} fill="none" stroke="currentColor" strokeWidth="0.8" />
      </svg>
      {ROUTES.map((route) => (
        <svg key={route.key} viewBox={`0 0 ${W} ${H}`} className={`venue-route venue-route-${route.key} absolute inset-0 size-full`}>
          <path d={route.d} fill="none" stroke="url(#venue-route-gradient)" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      ))}
      <span className="venue-pin absolute left-1/2 top-1/2">
        <span className="venue-pin-pulse absolute -left-4 -top-4 size-8 rounded-full border border-accent-bright" />
        <span className="absolute -left-2 -top-2 size-4 rounded-full bg-accent-bright shadow-[0_0_16px_4px_rgb(0_224_255/0.7)]" />
      </span>
    </div>
  );
}
