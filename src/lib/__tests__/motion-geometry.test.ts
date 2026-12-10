import { describe, expect, it } from "vitest";
import { flowPath, wedgePolygon } from "@/lib/motion-geometry";

describe("events dial wedges", () => {
  it("starts at the centre and samples the arc at least every 15 degrees", () => {
    const poly = wedgePolygon(0, 90);
    expect(poly.startsWith("polygon(50% 50%, 50.00% -22.00%")).toBe(true);
    expect(poly.split(",").length).toBe(1 + 7); // centre + 6 steps + end
    expect(poly.endsWith("122.00% 50.00%)")).toBe(true);
  });
});

describe("services flow path", () => {
  it("passes through every node and is straight when amplitude is 0", () => {
    const d = flowPath([14, 120, 230], 300, 0);
    expect(d.startsWith("M 24 0 L 24 14")).toBe(true);
    expect(d).toContain("24 120");
    expect(d).toContain("24 230");
    expect(d.endsWith("L 24 300")).toBe(true);
    expect(d).not.toMatch(/C (?!24 )/);
  });
});
