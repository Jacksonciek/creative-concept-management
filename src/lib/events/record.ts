import { events } from "@/content/events";

/** Counts are computed from the event list, so they never claim more than the record shows. */
export function trackRecord() {
  // The featured event is still to come, so it is not part of the record yet.
  const run = events.filter((e) => !e.featured);
  return {
    events: run.length,
    venues: new Set(run.filter((e) => e.venue).map((e) => e.venue)).size,
    cities: new Set(run.map((e) => e.city).filter(Boolean)).size,
    editions: run.filter((e) => e.slug.startsWith("centre-point-education-expo-")).length,
  };
}
