import type { Booth, FloorPlan } from "@/content/booths";

export const STATUS_FILL = {
  available: { fill: "rgb(1 162 255 / 0.14)", stroke: "#0a7cff" },
  reserved: { fill: "rgb(245 170 30 / 0.16)", stroke: "#d99a12" },
  sold: { fill: "rgb(4 17 28 / 0.06)", stroke: "rgb(4 17 28 / 0.28)" },
} as const;

type Labels = { stage: string; entrance: string; escalator: string };

/**
 * The atrium plan as SVG. Pure markup (no hooks) so the hero can render a static preview on the
 * server and the booth planner can make it interactive on the client.
 */
export function FloorPlanSvg({
  plan,
  labels,
  title,
  selected,
  onSelect,
  boothLabel,
  className,
}: {
  plan: FloorPlan;
  labels: Labels;
  title: string;
  selected?: string | null;
  onSelect?: (booth: Booth) => void;
  /** Accessible name per booth (interactive mode). */
  boothLabel?: (booth: Booth) => string;
  className?: string;
}) {
  const interactive = Boolean(onSelect);
  return (
    <svg viewBox={`0 0 ${plan.width} ${plan.height}`} role={interactive ? "group" : "img"} aria-label={title} className={className}>
      <defs>
        <pattern id="plan-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="rgb(4 17 28 / 0.05)" strokeWidth="1" />
        </pattern>
        <radialGradient id="plan-glow" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#005cff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#005cff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="10" y="10" width={plan.width - 20} height={plan.height - 20} rx="36" fill="#f7faff" stroke="rgb(4 17 28 / 0.12)" strokeWidth="2" />
      <rect x="10" y="10" width={plan.width - 20} height={plan.height - 20} rx="36" fill="url(#plan-grid)" />
      <ellipse cx={plan.width / 2} cy={plan.height / 2} rx={plan.width * 0.36} ry={plan.height * 0.34} fill="url(#plan-glow)" />

      {plan.landmarks.map((l) => (
        <g key={l.key}>
          <rect x={l.x} y={l.y} width={l.w} height={l.h} rx="14" fill="rgb(4 17 28 / 0.04)" stroke="rgb(4 17 28 / 0.22)" strokeDasharray="6 6" />
          <text x={l.x + l.w / 2} y={l.y + l.h / 2 + 6} textAnchor="middle" fontSize="18" fontWeight="600" fill="rgb(4 17 28 / 0.55)">
            {labels[l.key]}
          </text>
        </g>
      ))}

      {plan.booths.map((b) => {
        const colors = STATUS_FILL[b.status];
        const isSelected = selected === b.code;
        return (
          <g
            key={b.code}
            className={interactive ? "booth-rect" : undefined}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-pressed={interactive ? isSelected : undefined}
            aria-label={interactive ? boothLabel?.(b) : undefined}
            onClick={onSelect ? () => onSelect(b) : undefined}
            onKeyDown={
              onSelect
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(b);
                    }
                  }
                : undefined
            }
          >
            <rect
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              rx="10"
              fill={isSelected ? "#005cff" : colors.fill}
              stroke={isSelected ? "#04111c" : colors.stroke}
              strokeWidth={isSelected ? 3 : 1.5}
            />
            <text
              x={b.x + b.w / 2}
              y={b.y + b.h / 2 + 6}
              textAnchor="middle"
              fontSize="17"
              fontWeight="700"
              fill={isSelected ? "#ffffff" : b.status === "sold" ? "rgb(4 17 28 / 0.4)" : "#04111c"}
              pointerEvents="none"
            >
              {b.code}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
