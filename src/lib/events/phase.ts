import type { CcmEvent } from "@/content/events";

export const EVENT_TIME_ZONE = "Asia/Jakarta";
export type EventPhase = "upcoming" | "ongoing" | "past";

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

/**
 * Phase is derived from dates, never stored (CLAUDE.md 6.2). Events without confirmed dates
 * fall back to their year: a later year is upcoming, the current or an earlier year is past.
 */
export function eventPhase(event: Pick<CcmEvent, "startDate" | "endDate" | "year">, today: string): EventPhase {
  if (!event.startDate) return event.year > Number(today.slice(0, 4)) ? "upcoming" : "past";
  const end = event.endDate ?? event.startDate;
  if (today < event.startDate) return "upcoming";
  if (today > end) return "past";
  return "ongoing";
}

/** Newest first: by start date, then by year for events without dates. */
export function compareNewestFirst(a: CcmEvent, b: CcmEvent) {
  const ka = a.startDate ?? `${a.year}-12-31`;
  const kb = b.startDate ?? `${b.year}-12-31`;
  return kb.localeCompare(ka);
}
