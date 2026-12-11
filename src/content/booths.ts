/**
 * Booth floor plans, maintained in code (owner decision, 2026-12-11). The same codes will name
 * the meshes of the future 3D atrium (`booth_<CODE>`, CLAUDE.md 6.4).
 *
 * PLACEHOLDER: the layout, sizes and statuses below are a sketch of an atrium until the EO
 * sends the real floor plan for Centre Point Education Expo 2027. Sold booths show
 * "Brand (placeholder)" instead of inventing exhibitor names.
 */

export type BoothStatus = "available" | "reserved" | "sold";

export type Booth = {
  code: string;
  /** Rectangle in the plan's viewBox units. */
  x: number;
  y: number;
  w: number;
  h: number;
  sizeSqm: number;
  status: BoothStatus;
  brand?: string;
};

export type FloorPlan = {
  eventSlug: string;
  /** SVG viewBox width and height. */
  width: number;
  height: number;
  placeholder: boolean;
  /** Fixed landmarks drawn on the plan (not bookable). */
  landmarks: { key: "stage" | "entrance" | "escalator"; x: number; y: number; w: number; h: number }[];
  booths: Booth[];
};

function row(
  prefix: string,
  count: number,
  start: { x: number; y: number },
  step: { dx: number; dy: number },
  size: { w: number; h: number },
  statuses: Partial<Record<number, BoothStatus>>,
): Booth[] {
  return Array.from({ length: count }, (_, i) => {
    const status = statuses[i + 1] ?? "available";
    return {
      code: `${prefix}${String(i + 1).padStart(2, "0")}`,
      x: start.x + step.dx * i,
      y: start.y + step.dy * i,
      w: size.w,
      h: size.h,
      sizeSqm: 9,
      status,
      brand: status === "sold" ? "Brand (placeholder)" : undefined,
    };
  });
}

export const floorPlans: FloorPlan[] = [
  {
    eventSlug: "centre-point-education-expo-2027",
    width: 1000,
    height: 640,
    placeholder: true,
    landmarks: [
      { key: "stage", x: 380, y: 40, w: 240, h: 90 },
      { key: "entrance", x: 420, y: 590, w: 160, h: 40 },
      { key: "escalator", x: 60, y: 520, w: 110, h: 70 },
    ],
    booths: [
      // North wall, either side of the stage.
      ...row("A", 4, { x: 60, y: 40 }, { dx: 76, dy: 0 }, { w: 68, h: 68 }, { 1: "sold", 2: "sold", 4: "reserved" }),
      ...row("B", 4, { x: 652, y: 40 }, { dx: 76, dy: 0 }, { w: 68, h: 68 }, { 2: "sold", 3: "reserved" }),
      // West and east walls.
      ...row("C", 4, { x: 60, y: 150 }, { dx: 0, dy: 86 }, { w: 68, h: 78 }, { 1: "sold" }),
      ...row("D", 4, { x: 872, y: 150 }, { dx: 0, dy: 86 }, { w: 68, h: 78 }, { 3: "sold", 4: "reserved" }),
      // Centre islands.
      ...row("E", 4, { x: 250, y: 230 }, { dx: 130, dy: 0 }, { w: 110, h: 80 }, { 1: "sold", 3: "sold" }),
      ...row("F", 4, { x: 250, y: 360 }, { dx: 130, dy: 0 }, { w: 110, h: 80 }, { 2: "reserved" }),
      // South wall, either side of the entrance.
      ...row("G", 3, { x: 190, y: 520 }, { dx: 76, dy: 0 }, { w: 68, h: 68 }, {}),
      ...row("H", 3, { x: 610, y: 520 }, { dx: 76, dy: 0 }, { w: 68, h: 68 }, { 3: "sold" }),
    ],
  },
];

export function getFloorPlan(eventSlug: string) {
  return floorPlans.find((p) => p.eventSlug === eventSlug);
}
