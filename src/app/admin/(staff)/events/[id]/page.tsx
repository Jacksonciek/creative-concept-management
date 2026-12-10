import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { loadLookups } from "@/lib/admin/lookups";
import type { EventFormInput } from "@/lib/admin/event-schema";
import { EventForm } from "@/components/admin/event-form";

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [{ supabase }, t] = await Promise.all([requireStaff(), getTranslations("Admin")]);

  const [{ data: e }, { data: scopes }, lookups] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle(),
    supabase.from("event_scopes").select("scope_id").eq("event_id", id),
    loadLookups(supabase),
  ]);
  if (!e) notFound();

  const str = (v: number | null) => (v === null ? "" : String(v));
  const i18n = (v: { id: string; en?: string; "zh-CN"?: string } | null) => ({
    id: v?.id ?? "",
    en: v?.en ?? "",
    "zh-CN": v?.["zh-CN"] ?? "",
  });
  const initial: EventFormInput = {
    slug: e.slug,
    title: i18n(e.title_i18n),
    summary: i18n(e.summary_i18n),
    description: i18n(e.description_i18n),
    eventTypeId: e.event_type_id ?? "",
    cityId: e.city_id ?? "",
    scopeIds: (scopes ?? []).map((s) => s.scope_id),
    venueName: e.venue_name ?? "",
    venueAddress: e.venue_address ?? "",
    venueLat: str(e.venue_lat),
    venueLng: str(e.venue_lng),
    mapUrl: e.map_url ?? "",
    startDate: e.start_date,
    endDate: e.end_date,
    clientName: e.client_name ?? "",
    visitorsCount: str(e.visitors_count),
    exhibitorsCount: str(e.exhibitors_count),
    boothCount: str(e.booth_count),
    isPublished: e.is_published,
    isFeatured: e.is_featured,
    registrationOpen: e.registration_open,
  };

  return (
    <>
      <Link href="/admin" className="text-sm text-muted hover:text-text">
        ← {t("eventForm.back")}
      </Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-text-strong">{t("eventForm.editTitle")}</h1>
        <Link href={`/admin/events/${id}/media`} className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-white/5">
          {t("events.media")}
        </Link>
      </div>
      <EventForm id={id} lookups={lookups} initial={initial} />
    </>
  );
}
