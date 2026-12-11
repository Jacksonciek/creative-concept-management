import type { CcmEvent } from "@/content/events";
import { EVENT_TIME_ZONE } from "./phase";

/** A YYYY-MM-DD event date as an instant at noon in Jakarta (safe for any display zone). */
export function eventDate(date: string): Date {
  return new Date(`${date}T12:00:00+07:00`);
}

/** "19 – 23 Feb 2025", a single day, or null when the dates are not confirmed. */
export function formatEventDates(event: Pick<CcmEvent, "startDate" | "endDate">, locale: string, month: "short" | "long" = "short") {
  if (!event.startDate) return null;
  const fmt = new Intl.DateTimeFormat(locale, { day: "numeric", month, year: "numeric", timeZone: EVENT_TIME_ZONE });
  const start = eventDate(event.startDate);
  if (!event.endDate || event.endDate === event.startDate) return fmt.format(start);
  return fmt.formatRange(start, eventDate(event.endDate));
}
