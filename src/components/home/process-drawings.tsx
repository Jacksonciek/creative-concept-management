/**
 * The four drawings of "How we work" (owner point 16; drawn for CCM, one per step). Each stroke
 * or shape appears at its own moment: `d` (0..1) is when, within the scroll of its step (--s, set
 * by StickySteps). CSS: `.draw` traces a line, `.pop` raises a shape, `.sway` swings a beam.
 */
const at = (d: number) => ({ ["--d" as string]: d });

/** 1. Chat and brief: messages come in, then the brief is written. */
function Chat() {
  const lines = [0, 1, 2, 3];
  return (
    <>
      <g className="pop" style={at(0)}>
        <path d="M44 66h150a18 18 0 0 1 18 18v26a18 18 0 0 1-18 18H82l-24 20v-20H44a18 18 0 0 1-18-18V84a18 18 0 0 1 18-18Z" fill="url(#pd-a)" />
        <path d="M52 90h116M52 106h78" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g className="pop" style={at(0.14)}>
        <path d="M112 168h118a18 18 0 0 1 18 18v22a18 18 0 0 1-18 18v20l-24-20h-94a18 18 0 0 1-18-18v-22a18 18 0 0 1 18-18Z" fill="#fff" />
        <path d="M118 197h96" stroke="#005cff" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g className="pop" style={at(0.28)}>
        <rect x="26" y="262" width="120" height="44" rx="22" fill="url(#pd-a)" />
        {[60, 86, 112].map((x) => (
          <circle key={x} cx={x} cy="284" r="6" fill="#fff" />
        ))}
      </g>
      <path className="draw" style={at(0.32)} pathLength={1} d="M250 206c26 0 22-30 42-30" stroke="#00e0ff" strokeWidth="3" fill="none" />
      <g className="pop" style={at(0.4)}>
        <rect x="294" y="52" width="164" height="250" rx="20" fill="#fff" />
        <rect x="340" y="38" width="72" height="28" rx="14" fill="#005cff" />
      </g>
      {lines.map((i) => (
        <g key={i}>
          <rect className="pop" style={at(0.48 + i * 0.1)} x="316" y={96 + i * 48} width="24" height="24" rx="8" fill="#dcebff" />
          <path className="draw" style={at(0.54 + i * 0.1)} pathLength={1} d={`M321 ${108 + i * 48}l6 6 10-12`} stroke="#005cff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path className="draw" style={at(0.5 + i * 0.1)} pathLength={1} d={`M354 ${108 + i * 48}h${[78, 56, 70, 44][i]}`} stroke="#8aa4bd" strokeWidth="7" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

/** 2. Concept and venue: the atrium is drawn and the pin lands on it. */
function Venue() {
  const booths = [
    [150, 206], [196, 232], [242, 258], [288, 232], [334, 206], [288, 180], [242, 154], [196, 180],
  ];
  return (
    <>
      <path className="draw" style={at(0)} pathLength={1} d="M242 92 430 200 242 308 54 200Z" stroke="#7cc8ff" strokeWidth="3" fill="rgb(0 92 255 / 0.2)" strokeLinejoin="round" />
      <path className="draw" style={at(0.14)} pathLength={1} d="M242 122 378 200 242 278 106 200Z" stroke="#01a2ff" strokeWidth="2" fill="none" strokeLinejoin="round" strokeDasharray="1" />
      <path className="draw" style={at(0.2)} pathLength={1} d="M54 200v18l188 108 188-108v-18M242 308v18" stroke="#7cc8ff" strokeWidth="2" fill="none" strokeLinejoin="round" />
      {booths.map(([x, y], i) => (
        <path key={i} className="pop" style={at(0.28 + i * 0.045)} d={`M${x} ${y - 13}l23 13-23 13-23-13Z`} fill={i % 3 ? "#005cff" : "#00e0ff"} stroke="#fff" strokeOpacity="0.5" />
      ))}
      <ellipse className="pop" style={at(0.62)} cx="242" cy="206" rx="34" ry="18" fill="#fff" opacity="0.35" />
      <g className="drop" style={at(0.62)}>
        <path d="M242 206s-40-40-40-70a40 40 0 1 1 80 0c0 30-40 70-40 70Z" fill="#fff" />
        <circle cx="242" cy="136" r="15" fill="#005cff" />
      </g>
      <g className="pop" style={at(0.8)}>
        <rect x="318" y="44" width="136" height="54" rx="18" fill="#fff" />
        <path d="M338 71l9 9 16-18" stroke="#005cff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M376 64h58M376 80h36" stroke="#8aa4bd" strokeWidth="6" strokeLinecap="round" />
      </g>
    </>
  );
}

/** 3. Design and production: a booth is built from the floor up. */
function Build() {
  return (
    <>
      <path className="pop" style={at(0)} d="M242 322 60 228 242 134l182 94Z" fill="#0a4fd6" />
      <path className="pop" style={at(0)} d="M60 228v16l182 94 182-94v-16L242 322Z" fill="#003fa8" />
      <path className="pop" style={at(0.14)} d="M88 226V88l154-80v138Z" fill="#dcebff" />
      <path className="pop" style={at(0.24)} d="M242 146V8l154 80v138Z" fill="#fff" />
      <path className="pop" style={at(0.36)} d="M110 196v-82l62-32v82Z" fill="url(#pd-a)" />
      <path className="pop" style={at(0.44)} d="M276 80l92 48v66l-92-48Z" fill="#020c13" />
      <path className="draw" style={at(0.52)} pathLength={1} d="m290 128 22-6 18 24 24 4" stroke="#00e0ff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g className="pop" style={at(0.58)}>
        <path d="M188 236l54-28 46 24-54 28Z" fill="#fff" />
        <path d="M188 236v40l46 24v-40Z" fill="#cfe4ff" />
        <path d="M234 260v40l54-28v-40Z" fill="#01a2ff" />
      </g>
      <g className="pop" style={at(0.72)}>
        <path d="M66 100l176 92v34L66 134Z" fill="#005cff" />
        <path d="M242 192l176-92v34l-176 92Z" fill="#0a7cff" />
        <path d="M100 134l36 19M152 161l52 27M276 190l44-23M336 159l48-25" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path className="draw" style={at(0.84)} pathLength={1} d="M66 134v94M418 134v94M242 226v96" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </>
  );
}

/** 4. Show day: the lights come on over a full house, and the report follows. */
function Show() {
  const beams = [
    { x: 100, c: "#00e0ff", r: 16 },
    { x: 190, c: "#ffffff", r: 6 },
    { x: 290, c: "#01a2ff", r: -6 },
    { x: 380, c: "#00e0ff", r: -16 },
  ];
  return (
    <>
      <path className="draw" style={at(0)} pathLength={1} d="M40 44h400M40 64h400M40 44l20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20 20 20 20-20" stroke="#7cc8ff" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <path className="pop" style={at(0.12)} d="M84 262h312l34 34H50Z" fill="url(#pd-a)" />
      {beams.map((b, i) => (
        <g key={b.x} className="pop" style={at(0.22 + i * 0.07)}>
          <g className="sway" style={{ transformOrigin: `${b.x}px 70px`, ["--r" as string]: `${b.r}deg`, animationDelay: `${i * -1.1}s` }}>
            <path d={`M${b.x - 7} 72h14l44 192h-102Z`} fill={b.c} opacity="0.26" />
            <rect x={b.x - 12} y="60" width="24" height="18" rx="6" fill="#fff" />
          </g>
        </g>
      ))}
      <g className="pop" style={at(0.46)}>
        <circle cx="240" cy="190" r="15" fill="#fff" />
        <path d="M212 262v-26a28 28 0 0 1 56 0v26Z" fill="#fff" />
      </g>
      {Array.from({ length: 13 }, (_, i) => (
        <circle key={i} className="pop" style={at(0.52 + (i % 5) * 0.05)} cx={44 + i * 33} cy={i % 2 ? 330 : 320} r="17" fill={i % 4 ? "#0a3f9c" : "#01a2ff"} />
      ))}
      <g className="pop" style={at(0.8)}>
        <rect x="330" y="104" width="122" height="88" rx="18" fill="#fff" />
        <path d="M350 168v-22M372 168v-38M394 168v-28M416 168v-46" stroke="#005cff" strokeWidth="11" strokeLinecap="round" />
      </g>
    </>
  );
}

const DRAWINGS = [Chat, Venue, Build, Show];

export function ProcessDrawings() {
  return (
    <>
      <svg aria-hidden width="0" height="0" className="absolute">
        <linearGradient id="pd-a" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#005cff" />
          <stop offset="1" stopColor="#00b8ff" />
        </linearGradient>
      </svg>
      {DRAWINGS.map((Drawing, i) => (
        <svg key={i} aria-hidden data-scene viewBox="0 0 480 360" className="process-scene absolute inset-0 size-full p-6 sm:p-10">
          <Drawing />
        </svg>
      ))}
    </>
  );
}
