import { describe, expect, it } from "vitest";
import { targetWidths } from "./image.js";
import { outputSize } from "./video.js";
import { parseWatermark, renderWatermark, watermarkOffset } from "./watermark.js";

describe("watermark", () => {
  it("falls back to safe defaults for bad settings", () => {
    const w = parseWatermark({ position: "middle", opacity: 7, scale: -1, type: "image" });
    expect(w).toMatchObject({ type: "text", position: "bottom-right", opacity: 1, scale: 0.03 });
  });

  it("places the mark inside the frame with a scaled margin", () => {
    const frame = { width: 1600, height: 900 };
    const mark = { width: 288, height: 40 };
    expect(watermarkOffset(frame, mark, { position: "bottom-right", margin: 24 })).toEqual({ left: 1288, top: 836 });
    expect(watermarkOffset({ width: 800, height: 450 }, mark, { position: "top-left", margin: 24 })).toEqual({ left: 12, top: 12 });
  });

  it("renders a transparent PNG of the configured width", async () => {
    const { info } = await renderWatermark(parseWatermark({}), 1600);
    expect(info.format).toBe("png");
    expect(info.width).toBe(288);
  });
});

describe("sizes", () => {
  it("never upscales images", () => {
    expect(targetWidths(4000)).toEqual([480, 960, 1600]);
    expect(targetWidths(1000)).toEqual([480, 960]);
    expect(targetWidths(300)).toEqual([300]);
  });

  it("caps video at 1080p with even dimensions", () => {
    expect(outputSize(3840, 2160)).toEqual({ width: 1920, height: 1080 });
    expect(outputSize(1080, 1920)).toEqual({ width: 606, height: 1080 });
    expect(outputSize(641, 359)).toEqual({ width: 640, height: 358 });
  });
});
