function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export const config = {
  // Getters: read on first use, so pure helpers (and their tests) need no secrets.
  get supabaseUrl() {
    return required("SUPABASE_URL");
  },
  get supabaseSecretKey() {
    return required("SUPABASE_SECRET_KEY");
  },
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS ?? 5000),
  ffmpeg: process.env.FFMPEG_PATH ?? "ffmpeg",
  ffprobe: process.env.FFPROBE_PATH ?? "ffprobe",
  /** A job that keeps crashing the worker is failed after this many claims. */
  maxAttempts: 3,
  // Initial defaults from CLAUDE.md 6.7; adjust after measuring.
  imageWidths: [480, 960, 1600],
  videoMaxWidth: 1920,
  videoMaxHeight: 1080,
};
