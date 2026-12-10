import sharp from "sharp";

/**
 * Watermark settings, stored by the developer in `site_settings.watermark` (CLAUDE.md 6.7).
 * Values are placeholders until the EO supplies a design (section 9 item 4).
 */
export type WatermarkSettings = {
  type: "text" | "image";
  text?: string;
  /** Object path in the `brand-assets` bucket, for type "image" (transparent PNG). */
  imagePath?: string;
  position: "bottom-right" | "bottom-left" | "top-right" | "top-left" | "center";
  opacity: number;
  /** Watermark width as a fraction of the output width. */
  scale: number;
  /** Margin in px at a 1600 px wide output; scaled with the output. */
  margin: number;
};

export const DEFAULT_WATERMARK: WatermarkSettings = {
  type: "text",
  text: "Creative Concept Management",
  position: "bottom-right",
  opacity: 0.5,
  scale: 0.18,
  margin: 24,
};

export function parseWatermark(value: unknown): WatermarkSettings {
  const v = (value ?? {}) as Partial<WatermarkSettings>;
  const clamp = (n: unknown, min: number, max: number, fallback: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  const positions: WatermarkSettings["position"][] = ["bottom-right", "bottom-left", "top-right", "top-left", "center"];
  return {
    type: v.type === "image" && v.imagePath ? "image" : "text",
    text: typeof v.text === "string" && v.text.trim() ? v.text : DEFAULT_WATERMARK.text,
    imagePath: v.imagePath,
    position: positions.includes(v.position!) ? v.position! : DEFAULT_WATERMARK.position,
    opacity: clamp(v.opacity, 0.05, 1, DEFAULT_WATERMARK.opacity),
    scale: clamp(v.scale, 0.03, 0.9, DEFAULT_WATERMARK.scale),
    margin: clamp(v.margin, 0, 400, DEFAULT_WATERMARK.margin),
  };
}

/** Top-left corner of the watermark inside the output frame. */
export function watermarkOffset(
  frame: { width: number; height: number },
  mark: { width: number; height: number },
  settings: Pick<WatermarkSettings, "position" | "margin">,
) {
  const m = Math.round((settings.margin * frame.width) / 1600);
  const right = frame.width - mark.width - m;
  const bottom = frame.height - mark.height - m;
  const pos = {
    "bottom-right": { left: right, top: bottom },
    "bottom-left": { left: m, top: bottom },
    "top-right": { left: right, top: m },
    "top-left": { left: m, top: m },
    center: { left: (frame.width - mark.width) / 2, top: (frame.height - mark.height) / 2 },
  }[settings.position];
  return { left: Math.max(0, Math.round(pos.left)), top: Math.max(0, Math.round(pos.top)) };
}

function escapeXml(s: string) {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);
}

/**
 * Renders the watermark as a transparent PNG sized for a frame of `frameWidth` px.
 * Opacity is baked into the PNG, so sharp and FFmpeg can composite it as-is.
 */
export async function renderWatermark(settings: WatermarkSettings, frameWidth: number, logo?: Buffer) {
  const width = Math.max(16, Math.round(frameWidth * settings.scale));

  if (settings.type === "image" && logo) {
    const resized = await sharp(logo).resize({ width }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { data, info } = resized;
    for (let i = 3; i < data.length; i += 4) data[i] = Math.round(data[i]! * settings.opacity);
    return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer({ resolveWithObject: true });
  }

  const text = settings.text ?? DEFAULT_WATERMARK.text!;
  // Approximate glyph width for a sans-serif font; the SVG is clipped to `width` anyway.
  const fontSize = Math.max(8, Math.round(width / (0.56 * text.length)));
  const height = Math.round(fontSize * 1.5);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <text x="50%" y="${Math.round(fontSize * 1.1)}" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif"
    font-size="${fontSize}" font-weight="600" fill="#ffffff" fill-opacity="${settings.opacity}"
    stroke="#020c13" stroke-opacity="${settings.opacity * 0.6}" stroke-width="${Math.max(1, fontSize / 18)}"
    paint-order="stroke">${escapeXml(text)}</text>
</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer({ resolveWithObject: true });
}
