import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { config } from "./config.js";
import { JobError, MESSAGES } from "./errors.js";
import type { MediaStore } from "./storage.js";
import { renderWatermark, watermarkOffset, type WatermarkSettings } from "./watermark.js";

function run(cmd: string, args: string[]) {
  return new Promise<string>((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} exited ${code}: ${err}`))));
  });
}

type Probe = { width: number; height: number; duration: number | null };

export async function probe(file: string): Promise<Probe> {
  const raw = await run(config.ffprobe, ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", file]).catch(
    (e) => {
      throw new JobError(MESSAGES.invalidVideo, e);
    },
  );
  const json = JSON.parse(raw) as {
    streams?: { codec_type?: string; width?: number; height?: number; side_data_list?: { rotation?: number }[]; tags?: { rotate?: string } }[];
    format?: { duration?: string };
  };
  const video = json.streams?.find((s) => s.codec_type === "video");
  if (!video?.width || !video.height) throw new JobError(MESSAGES.invalidVideo, "no video stream");
  // Phone videos store rotation as metadata; FFmpeg auto-rotates, so swap the display size.
  const rotation = Math.abs(Number(video.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? video.tags?.rotate ?? 0));
  const turned = rotation === 90 || rotation === 270;
  const duration = Number(json.format?.duration);
  return {
    width: turned ? video.height : video.width,
    height: turned ? video.width : video.height,
    duration: Number.isFinite(duration) ? duration : null,
  };
}

/** Output size capped at 1080p (CLAUDE.md 6.7), even dimensions for H.264. */
export function outputSize(width: number, height: number, maxW = config.videoMaxWidth, maxH = config.videoMaxHeight) {
  const ratio = Math.min(1, maxW / width, maxH / height);
  const even = (n: number) => Math.max(2, Math.floor((n * ratio) / 2) * 2);
  return { width: even(width), height: even(height) };
}

/**
 * Videos (CLAUDE.md 6.7): H.264 + AAC MP4 with faststart, capped resolution, watermark
 * overlay, and a poster frame taken from the watermarked output (so it is watermarked too).
 */
export async function processVideo(
  file: string,
  workDir: string,
  outPrefix: string,
  store: MediaStore,
  watermark: WatermarkSettings,
  logo?: Buffer,
) {
  const info = await probe(file);
  const size = outputSize(info.width, info.height);
  const mark = await renderWatermark(watermark, size.width, logo);
  const offset = watermarkOffset(size, mark.info, watermark);

  const markFile = join(workDir, "watermark.png");
  const outFile = join(workDir, "out.mp4");
  const posterFile = join(workDir, "poster.jpg");
  await writeFile(markFile, mark.data);

  await run(config.ffmpeg, [
    "-y", "-i", file, "-i", markFile,
    "-filter_complex", `[0:v]scale=${size.width}:${size.height}[v];[v][1:v]overlay=${offset.left}:${offset.top}`,
    "-map", "0:a?",
    "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart",
    outFile,
  ]);
  const seek = info.duration ? Math.min(1, info.duration / 2) : 0;
  await run(config.ffmpeg, ["-y", "-ss", String(seek), "-i", outFile, "-frames:v", "1", "-q:v", "3", posterFile]);

  const videoPath = `${outPrefix}/video.mp4`;
  const posterPath = `${outPrefix}/poster.webp`;
  await store.putProcessed(videoPath, await readFile(outFile), "video/mp4");
  await store.putProcessed(posterPath, await sharp(posterFile).webp({ quality: 80 }).toBuffer(), "image/webp");

  return {
    processed_path: videoPath,
    thumbnail_path: posterPath,
    variants: [],
    width: size.width,
    height: size.height,
    duration_seconds: info.duration === null ? null : Math.round(info.duration),
  };
}
