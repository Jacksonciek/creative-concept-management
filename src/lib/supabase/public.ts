import { createClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Anonymous client for public reads. No cookies, so results can be cached ("use cache").
 * RLS decides what is visible: published events, ready media, public settings.
 */
export function createPublicClient() {
  return createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function publicStorageUrl(bucket: "media" | "models" | "brand-assets", path: string) {
  return `${publicEnv.supabaseUrl}/storage/v1/object/public/${bucket}/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}
