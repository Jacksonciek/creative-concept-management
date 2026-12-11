import "server-only";
import { cacheLife } from "next/cache";
import { todayInJakarta } from "./phase";

/**
 * Today's Jakarta date for server rendering. Cached (pages are prerendered with
 * cacheComponents), so event phases refresh at most a few hours after midnight.
 */
export async function getToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return todayInJakarta();
}
