import { createClient } from "@supabase/supabase-js";
import { writeFile } from "node:fs/promises";
import { config } from "./config.js";

/**
 * Storage abstraction for the worker (CLAUDE.md 6.7, 9.14). Video storage and delivery are
 * undecided: to move processed files elsewhere (e.g. Cloudflare R2), implement MediaStore
 * for that provider and change `createStore`, plus `src/lib/media/storage.ts` in the app.
 */
export interface MediaStore {
  /** Downloads a private original to a local file. */
  downloadOriginal(path: string, destination: string): Promise<void>;
  /** Writes a public, processed (watermarked) file. */
  putProcessed(path: string, body: Buffer, contentType: string): Promise<void>;
  removeProcessed(paths: string[]): Promise<void>;
}

export const supabase = createClient(config.supabaseUrl, config.supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

export function createStore(): MediaStore {
  return {
    async downloadOriginal(path, destination) {
      const { data, error } = await supabase.storage.from("originals").download(path);
      if (error || !data) throw new Error(`download failed: ${error?.message ?? "no data"}`);
      await writeFile(destination, Buffer.from(await data.arrayBuffer()));
    },
    async putProcessed(path, body, contentType) {
      const { error } = await supabase.storage
        .from("media")
        .upload(path, body, { contentType, upsert: true, cacheControl: "31536000" });
      if (error) throw new Error(`upload failed: ${error.message}`);
    },
    async removeProcessed(paths) {
      if (!paths.length) return;
      const { error } = await supabase.storage.from("media").remove(paths);
      if (error) throw new Error(`remove failed: ${error.message}`);
    },
  };
}

export async function loadLogo(path: string) {
  const { data, error } = await supabase.storage.from("brand-assets").download(path);
  if (error || !data) throw new Error(`watermark logo missing: ${path}`);
  return Buffer.from(await data.arrayBuffer());
}
