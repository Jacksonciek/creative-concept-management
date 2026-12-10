import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { config } from "./config.js";
import { JobError, MESSAGES } from "./errors.js";
import type { MediaStore } from "./storage.js";
import { renderWatermark, watermarkOffset, type WatermarkSettings } from "./watermark.js";

const FORMATS = new Set(["jpeg", "png", "webp"]);

/** Output widths: the configured ones below the original width, plus the original if smaller. */
export function targetWidths(originalWidth: number, widths = config.imageWidths) {
  const below = widths.filter((w) => w <= originalWidth);
  return below.length ? below : [originalWidth];
}

/**
 * Images (CLAUDE.md 6.7): auto-orient, responsive WebP widths, watermark, metadata stripped
 * (sharp drops EXIF/GPS unless asked to keep it), smallest width doubles as the thumbnail.
 */
export async function processImage(
  file: string,
  outPrefix: string,
  store: MediaStore,
  watermark: WatermarkSettings,
  logo?: Buffer,
) {
  const input = await readFile(file);
  // Content check: sharp reads the real format from the bytes, not the extension.
  const meta = await sharp(input).metadata().catch((e) => {
    throw new JobError(MESSAGES.invalidImage, e);
  });
  if (!meta.format || !FORMATS.has(meta.format)) throw new JobError(MESSAGES.invalidImage, meta.format);

  const oriented = await sharp(input, { failOn: "error" }).rotate().toBuffer({ resolveWithObject: true });
  const variants: { width: number; path: string }[] = [];

  for (const width of targetWidths(oriented.info.width)) {
    const resized = await sharp(oriented.data).resize({ width, withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
    const frame = { width: resized.info.width, height: resized.info.height };
    const mark = await renderWatermark(watermark, frame.width, logo);
    const offset = watermarkOffset(frame, mark.info, watermark);
    const out = await sharp(resized.data)
      .composite([{ input: mark.data, ...offset }])
      .webp({ quality: 80 })
      .toBuffer();
    const path = `${outPrefix}/w${frame.width}.webp`;
    await store.putProcessed(path, out, "image/webp");
    variants.push({ width: frame.width, path });
  }

  const largest = variants.at(-1)!;
  const ratio = oriented.info.height / oriented.info.width;
  return {
    processed_path: largest.path,
    thumbnail_path: variants[0]!.path,
    variants,
    width: largest.width,
    height: Math.round(largest.width * ratio),
    duration_seconds: null,
  };
}
