import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient, publicStorageUrl } from "@/lib/supabase/public";
import type { EventPhase, EventRow, I18nText, LookupRow, MediaRow } from "@/lib/supabase/database.types";
import { eventPhase, selectHeroEvent, todayInJakarta } from "@/lib/events/phase";

/** Cache tags. Admin mutations call updateTag() with these (CLAUDE.md 6.8). */
export const TAGS = {
  events: "events",
  event: (slug: string) => `event:${slug}`,
  media: "media",
  settings: "settings",
  lookups: "lookups",
} as const;

export type PublicEvent = EventRow & {
  phase: EventPhase;
  city: LookupRow | null;
  eventType: LookupRow | null;
  cover: PublicMedia | null;
};

export type PublicMedia = {
  id: string;
  kind: "image" | "video";
  url: string;
  posterUrl: string | null;
  srcSet: { width: number; url: string }[];
  width: number | null;
  height: number | null;
  caption: I18nText | null;
};

// Data reads fail soft: a broken connection renders empty states instead of crashing the
// public site. The error is logged so it is visible in server logs.
function logError(scope: string, error: unknown) {
  console.error(`[data:${scope}]`, error);
}

function toPublicMedia(m: MediaRow): PublicMedia {
  const variants = [...(m.variants ?? [])].sort((a, b) => a.width - b.width);
  return {
    id: m.id,
    kind: m.kind,
    url: publicStorageUrl("media", m.processed_path ?? variants.at(-1)?.path ?? ""),
    posterUrl: m.thumbnail_path ? publicStorageUrl("media", m.thumbnail_path) : null,
    srcSet: variants.map((v) => ({ width: v.width, url: publicStorageUrl("media", v.path) })),
    width: m.width,
    height: m.height,
    caption: m.caption_i18n,
  };
}

export async function getLookups() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.lookups);
  const sb = createPublicClient();
  const [cities, types, scopes] = await Promise.all([
    sb.from("cities").select("*").order("slug"),
    sb.from("event_types").select("*").order("sort_order"),
    sb.from("scopes").select("*").order("sort_order"),
  ]);
  for (const r of [cities, types, scopes]) if (r.error) logError("lookups", r.error);
  return {
    cities: (cities.data ?? []).map((c) => ({ ...c, sort_order: 0 })) as LookupRow[],
    eventTypes: (types.data ?? []) as LookupRow[],
    scopes: (scopes.data ?? []) as LookupRow[],
  };
}

/** All published events with phase, city, type and cover. Phase is recomputed per render day. */
export async function getPublishedEvents(): Promise<PublicEvent[]> {
  "use cache";
  // Phase changes at midnight Jakarta time: keep the cache short enough to follow it.
  cacheLife("hours");
  cacheTag(TAGS.events, TAGS.media);
  const sb = createPublicClient();
  const { data: events, error } = await sb
    .from("events_public")
    .select("*")
    .order("start_date", { ascending: true });
  if (error) {
    logError("events", error);
    return [];
  }
  const coverIds = events.map((e) => e.cover_media_id).filter((id): id is string => !!id);
  const [{ cities, eventTypes }, covers] = await Promise.all([
    getLookups(),
    coverIds.length
      ? sb.from("media").select("*").in("id", coverIds)
      : Promise.resolve({ data: [] as MediaRow[], error: null }),
  ]);
  if (covers.error) logError("covers", covers.error);
  const coverById = new Map((covers.data ?? []).map((m) => [m.id, toPublicMedia(m as MediaRow)]));
  const today = todayInJakarta();

  return events.map((e) => ({
    ...(e as EventRow),
    phase: eventPhase(e.start_date, e.end_date, today),
    city: cities.find((c) => c.id === e.city_id) ?? null,
    eventType: eventTypes.find((t) => t.id === e.event_type_id) ?? null,
    cover: e.cover_media_id ? (coverById.get(e.cover_media_id) ?? null) : null,
  }));
}

/** Hero event (CLAUDE.md 6.2), computed inside the cache so "today" stays consistent. */
export async function getHeroEvent(): Promise<PublicEvent | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.events);
  return selectHeroEvent(await getPublishedEvents(), todayInJakarta());
}

export async function getEventBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.event(slug), TAGS.events, TAGS.media);
  const event = (await getPublishedEvents()).find((e) => e.slug === slug) ?? null;
  if (!event) return null;
  const sb = createPublicClient();
  const [media, scopes, booths] = await Promise.all([
    sb.from("media").select("*").eq("event_id", event.id).order("sort_order"),
    sb.from("event_scopes").select("scope_id").eq("event_id", event.id),
    sb.from("booths_public").select("*").eq("event_id", event.id).order("code"),
  ]);
  for (const r of [media, scopes, booths]) if (r.error) logError("event", r.error);
  const { scopes: allScopes } = await getLookups();
  const scopeIds = new Set((scopes.data ?? []).map((s) => s.scope_id));
  return {
    event,
    media: ((media.data ?? []) as MediaRow[]).map(toPublicMedia),
    scopes: allScopes.filter((s) => scopeIds.has(s.id)),
    booths: booths.data ?? [],
  };
}

export type SiteSettings = {
  contact: { whatsapp: string; email: string; address_i18n?: I18nText };
  socials: Partial<Record<"instagram" | "tiktok" | "youtube" | "facebook" | "linkedin", string | null>>;
  stats: { placeholder?: boolean; items: { key: string; value: number }[] };
  hero_fallback: { type: "gradient" | "image" | "video"; path?: string };
};

/** [PLACEHOLDER] defaults used until site_settings rows exist (CLAUDE.md 9.3, 9.6). */
const DEFAULT_SETTINGS: SiteSettings = {
  contact: { whatsapp: "6200000000000", email: "placeholder@example.com" },
  socials: {},
  stats: { placeholder: true, items: [] },
  hero_fallback: { type: "gradient" },
};

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.settings);
  const { data, error } = await createPublicClient().from("site_settings").select("key, value");
  if (error) logError("settings", error);
  const byKey = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return { ...DEFAULT_SETTINGS, ...byKey } as SiteSettings;
}
