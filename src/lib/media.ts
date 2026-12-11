import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";

/** Supabase only stores event photos/videos: bucket `event-media`, one folder per event slug. */
export const MEDIA_BUCKET = "event-media";

export type EventMedia = {
  name: string;
  kind: "image" | "video";
  url: string;
};

const VIDEO = /\.(mp4|webm)$/i;
const IMAGE = /\.(jpe?g|png|webp|avif)$/i;

function storageConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}

export function publicMediaUrl(baseUrl: string, path: string) {
  return `${baseUrl}/storage/v1/object/public/${MEDIA_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

/**
 * Lists the files in `event-media/<slug>/`, sorted by name. Returns [] when Supabase is not
 * configured or the request fails: the gallery then shows placeholder tiles.
 */
export async function getEventMedia(slug: string): Promise<EventMedia[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(`media:${slug}`);

  const config = storageConfig();
  if (!config) return [];
  try {
    const supabase = createClient(config.url, config.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .list(slug, { limit: 500, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    return (data ?? [])
      .filter((f) => IMAGE.test(f.name) || VIDEO.test(f.name))
      .map((f) => ({
        name: f.name,
        kind: VIDEO.test(f.name) ? "video" : "image",
        url: publicMediaUrl(config.url, `${slug}/${f.name}`),
      }));
  } catch (error) {
    // Expected until the event-media bucket and its read policy exist (see the migration).
    console.warn(`[media] listing ${slug} failed: ${error instanceof Error ? error.message : String(error)}`);
    return [];
  }
}
