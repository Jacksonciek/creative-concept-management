import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { requireStaff } from "@/lib/admin/auth";
import { UPLOAD_LIMITS } from "@/lib/media/storage";
import { publicStorageUrl } from "@/lib/supabase/public";
import { MediaManager, type AdminMediaItem } from "@/components/admin/media-manager";

export default async function EventMediaPage({ params }: PageProps<"/admin/events/[id]/media">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [{ supabase }, t] = await Promise.all([requireStaff(), getTranslations("Admin")]);

  const [{ data: event }, { data: media, error }] = await Promise.all([
    supabase.from("events").select("id, title_i18n, cover_media_id").eq("id", id).maybeSingle(),
    supabase
      .from("media")
      .select("id, kind, status, error, thumbnail_path, caption_i18n, sort_order")
      .eq("event_id", id)
      .order("sort_order")
      .order("created_at"),
  ]);
  if (!event) notFound();
  if (error) throw error;

  const items: AdminMediaItem[] = media.map((m) => ({
    id: m.id,
    kind: m.kind,
    status: m.status,
    error: m.error,
    thumbnailUrl: m.thumbnail_path ? publicStorageUrl("media", m.thumbnail_path) : null,
    caption: { id: m.caption_i18n?.id ?? "", en: m.caption_i18n?.en ?? "", "zh-CN": m.caption_i18n?.["zh-CN"] ?? "" },
  }));

  return (
    <>
      <Link href={`/admin/events/${id}`} className="text-sm text-muted hover:text-text">
        ← {event.title_i18n.id}
      </Link>
      <h1 className="mt-4 text-2xl font-semibold text-text-strong">{t("media.title")}</h1>
      <MediaManager eventId={id} coverId={event.cover_media_id} items={items} limits={UPLOAD_LIMITS} />
    </>
  );
}
