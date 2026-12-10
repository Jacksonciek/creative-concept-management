// Pure geometry for the 6.12 motion components (unit-tested, no DOM).

export const FLOW_GUTTER = 48; // px, the SVG column left of the service items
export const FLOW_NODE_X = FLOW_GUTTER / 2;

/** clip-path polygon for a wedge from `a0` to `a1` degrees (0 = 12 o'clock, clockwise). */
export function wedgePolygon(a0: number, a1: number, radius = 72) {
  const point = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(50 + Math.cos(rad) * radius).toFixed(2)}% ${(50 + Math.sin(rad) * radius).toFixed(2)}%`;
  };
  const steps = Math.max(1, Math.ceil((a1 - a0) / 15));
  const arc = Array.from({ length: steps + 1 }, (_, i) => point(a0 + ((a1 - a0) * i) / steps));
  return `polygon(50% 50%, ${arc.join(", ")})`;
}

/** Path through every node, bulging left and right between them (straight when amp is 0). */
export function flowPath(nodes: number[], height: number, amp: number) {
  if (nodes.length === 0) return "";
  let d = `M ${FLOW_NODE_X} 0 L ${FLOW_NODE_X} ${nodes[0]}`;
  for (let i = 1; i < nodes.length; i++) {
    const [y0, y1] = [nodes[i - 1], nodes[i]];
    const side = i % 2 ? 1 : -1;
    const mid = (y0 + y1) / 2;
    d += ` C ${FLOW_NODE_X + side * amp} ${mid}, ${FLOW_NODE_X + side * amp} ${mid}, ${FLOW_NODE_X} ${y1}`;
  }
  return `${d} L ${FLOW_NODE_X} ${height}`;
}
