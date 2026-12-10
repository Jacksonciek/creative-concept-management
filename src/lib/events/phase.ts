import type { EventPhase } from "@/lib/supabase/database.types";

export const EVENT_TIME_ZONE = "Asia/Jakarta";

/** Today's date (YYYY-MM-DD) in Asia/Jakarta. */
export function todayInJakarta(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: EVENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Phase is derived from dates, never stored (CLAUDE.md 6.2). Dates are YYYY-MM-DD strings. */
export function eventPhase(startDate: string, endDate: string, today: string): EventPhase {
  if (today < startDate) return "upcoming";
  if (today > endDate) return "past";
  return "ongoing";
}

type HeroCandidate = {
  start_date: string;
  end_date: string;
  is_featured: boolean;
  is_published: boolean;
};

/**
 * Hero selection (CLAUDE.md 6.2): featured upcoming/ongoing event with the earliest start,
 * otherwise the nearest upcoming/ongoing event; null means "show the fallback hero".
 * Ongoing events stay eligible until end_date (assumption 9.9).
 */
export function selectHeroEvent<T extends HeroCandidate>(events: T[], today: string): T | null {
  const eligible = events
    .filter((e) => e.is_published && eventPhase(e.start_date, e.end_date, today) !== "past")
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  return eligible.find((e) => e.is_featured) ?? eligible[0] ?? null;
}
