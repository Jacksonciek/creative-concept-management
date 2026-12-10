import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, MediaRow } from "@/lib/supabase/database.types";

/**
 * Media storage abstraction (CLAUDE.md 6.7, 9.14). The video provider is undecided, so the
 * admin and the worker only talk to storage through this module and the worker's twin
 * (worker/src/storage.ts). Swapping the provider means changing these two files.
 */
export const BUCKETS = { originals: "originals", processed: "media" } as const;

export type UploadLimits = { imageBytes: number; videoBytes: number };
export const UPLOAD_LIMITS: UploadLimits = {
  imageBytes: 25 * 1024 * 1024,
  videoBytes: 500 * 1024 * 1024, // matches the originals bucket limit
};

/** All processed object paths of a media row (main file, thumbnail/poster, variants). */
export function processedPaths(row: Pick<MediaRow, "processed_path" | "thumbnail_path" | "variants">): string[] {
  const paths = [row.processed_path, row.thumbnail_path, ...(row.variants ?? []).map((v) => v.path)];
  return [...new Set(paths.filter((p): p is string => !!p))];
}

/** Deletes originals and processed outputs. Returns the first error, if any. */
export async function deleteMediaFiles(
  supabase: SupabaseClient<Database>,
  rows: Pick<MediaRow, "original_path" | "processed_path" | "thumbnail_path" | "variants">[],
) {
  const originals = rows.map((r) => r.original_path);
  const processed = rows.flatMap(processedPaths);
  const results = await Promise.all([
    originals.length ? supabase.storage.from(BUCKETS.originals).remove(originals) : null,
    processed.length ? supabase.storage.from(BUCKETS.processed).remove(processed) : null,
  ]);
  return results.find((r) => r?.error)?.error ?? null;
}
