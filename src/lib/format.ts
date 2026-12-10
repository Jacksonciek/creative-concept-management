import { EVENT_TIME_ZONE } from "@/lib/events/phase";

/** A YYYY-MM-DD event date as an instant at noon in Jakarta (safe for any display zone). */
export function eventDate(date: string): Date {
  return new Date(`${date}T12:00:00+07:00`);
}

export const EVENT_DATE_FORMAT = {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: EVENT_TIME_ZONE,
} as const;
