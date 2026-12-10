import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { config } from "./config.js";
import { JobError, MESSAGES } from "./errors.js";
import { processImage } from "./image.js";
import { createStore, loadLogo, supabase } from "./storage.js";
import { processVideo } from "./video.js";
import { parseWatermark } from "./watermark.js";

type Job = { id: string; event_id: string; kind: "image" | "video"; original_path: string; attempts: number };

const store = createStore();
let stopping = false;

async function claim(): Promise<Job | null> {
  const { data, error } = await supabase.rpc("claim_next_media");
  if (error) throw error;
  return (data as Job[] | null)?.[0] ?? null;
}

async function settings() {
  const { data } = await supabase.from("site_settings").select("value").eq("key", "watermark").maybeSingle();
  const watermark = parseWatermark(data?.value);
  const logo = watermark.type === "image" && watermark.imagePath ? await loadLogo(watermark.imagePath) : undefined;
  return { watermark, logo };
}

async function fail(job: Job, message: string) {
  await supabase.from("media").update({ status: "failed", error: message, locked_at: null }).eq("id", job.id);
}

async function handle(job: Job) {
  if (job.attempts > config.maxAttempts) return fail(job, MESSAGES.tooManyAttempts);

  const workDir = await mkdtemp(join(tmpdir(), "ccm-media-"));
  // Processed files live under <event>/<media>/ so they are easy to find and delete.
  const outPrefix = `${job.event_id}/${job.id}`;
  try {
    const original = join(workDir, `original${extname(job.original_path)}`);
    await store.downloadOriginal(job.original_path, original);
    const { watermark, logo } = await settings();
    const result =
      job.kind === "image"
        ? await processImage(original, outPrefix, store, watermark, logo)
        : await processVideo(original, workDir, outPrefix, store, watermark, logo);

    const { data, error } = await supabase
      .from("media")
      .update({ ...result, status: "ready", error: null, locked_at: null })
      .eq("id", job.id)
      .select("id");
    if (error) throw error;
    // The row was deleted while we worked: drop the orphaned outputs.
    if (!data?.length) await store.removeProcessed([result.processed_path, result.thumbnail_path, ...result.variants.map((v) => v.path)]);
    console.log(`[worker] ready ${job.kind} ${job.id}`);
  } catch (e) {
    console.error(`[worker] failed ${job.id}`, e instanceof JobError ? e.detail : e);
    await fail(job, e instanceof JobError ? e.message : MESSAGES.failed);
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}

async function main() {
  console.log("[worker] started");
  while (!stopping) {
    try {
      const job = await claim();
      if (job) await handle(job);
      else await sleep(config.pollIntervalMs);
    } catch (e) {
      console.error("[worker] loop error", e);
      await sleep(config.pollIntervalMs);
    }
  }
  console.log("[worker] stopped");
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    // Finish the current job; a crash mid-job is recovered by the 30 minute reclaim.
    stopping = true;
  });
}

void main();
