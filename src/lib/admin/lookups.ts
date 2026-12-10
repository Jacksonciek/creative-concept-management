import "server-only";
import type { requireStaff } from "./auth";

type Supabase = Awaited<ReturnType<typeof requireStaff>>["supabase"];

export async function loadLookups(supabase: Supabase) {
  const [cities, types, scopes] = await Promise.all([
    supabase.from("cities").select("id, slug, name_i18n").order("slug"),
    supabase.from("event_types").select("id, slug, name_i18n").order("sort_order"),
    supabase.from("scopes").select("id, slug, name_i18n").order("sort_order"),
  ]);
  const option = (r: { id: string; name_i18n: { id: string } }) => ({ value: r.id, label: r.name_i18n.id });
  return {
    cities: (cities.data ?? []).map(option),
    eventTypes: (types.data ?? []).map(option),
    scopes: (scopes.data ?? []).map(option),
  };
}

export type Lookups = Awaited<ReturnType<typeof loadLookups>>;
