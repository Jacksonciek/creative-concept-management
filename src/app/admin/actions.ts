"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { staffOrNull } from "@/lib/admin/auth";
import { eventSchema, i18nOptional, toEventColumns, type EventFormInput } from "@/lib/admin/event-schema";
import { TAGS } from "@/lib/data/public";
import { deleteMediaFiles } from "@/lib/media/storage";
import { createSessionClient } from "@/lib/supabase/server";
import type { MediaRow } from "@/lib/supabase/database.types";

// Every action re-checks staff access (CLAUDE.md 6.8) and returns error keys from
// messages/admin.id.json. Public pages are invalidated with updateTag (read-your-writes).

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

function invalidate(...slugs: (string | null | undefined)[]) {
  updateTag(TAGS.events);
  updateTag(TAGS.media);
  for (const slug of slugs) if (slug) updateTag(TAGS.event(slug));
}

// Auth ------------------------------------------------------------------------------

export async function signIn(_: unknown, formData: FormData): Promise<{ error: string } | undefined> {
  const credentials = z
    .object({ email: z.email(), password: z.string().min(1).max(200) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!credentials.success) return { error: "invalid" };

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword(credentials.data);
  if (error) return { error: "invalid" };
  const { data: isStaff } = await supabase.rpc("is_staff");
  if (!isStaff) {
    await supabase.auth.signOut();
    return { error: "notStaff" };
  }
  redirect("/admin");
}

export async function signOut() {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Events ----------------------------------------------------------------------------

export async function saveEvent(id: string | null, input: EventFormInput): Promise<Result<{ id: string }>> {
  const staff = await staffOrNull();
  if (!staff) return { ok: false, error: "server" };

  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: "invalid", fieldErrors };
  }
  const { supabase } = staff;
  const columns = toEventColumns(parsed.data);

  let previousSlug: string | null = null;
  if (id) {
    const { data: prev } = await supabase.from("events").select("slug").eq("id", id).maybeSingle();
    previousSlug = prev?.slug ?? null;
  }
  const query = id
    ? supabase.from("events").update(columns).eq("id", id).select("id").single()
    : supabase.from("events").insert(columns).select("id").single();
  const { data, error } = await query;
  if (error || !data) {
    if (error?.code === "23505") return { ok: false, error: "invalid", fieldErrors: { slug: "slugTaken" } };
    console.error("[admin] saveEvent", error);
    return { ok: false, error: "server" };
  }

  // Replace scopes.
  const del = await supabase.from("event_scopes").delete().eq("event_id", data.id);
  const ins = parsed.data.scopeIds.length
    ? await supabase.from("event_scopes").insert(parsed.data.scopeIds.map((scope_id) => ({ event_id: data.id, scope_id })))
    : { error: null };
  if (del.error || ins.error) console.error("[admin] scopes", del.error ?? ins.error);

  invalidate(previousSlug, columns.slug);
  return { ok: true, id: data.id };
}

export async function deleteEvent(id: string): Promise<Result> {
  const staff = await staffOrNull();
  if (!staff) return { ok: false, error: "server" };
  const { supabase } = staff;

  const [{ data: event }, { data: media }] = await Promise.all([
    supabase.from("events").select("slug").eq("id", id).maybeSingle(),
    supabase.from("media").select("original_path, processed_path, thumbnail_path, variants").eq("event_id", id),
  ]);
  if (!event) return { ok: false, error: "server" };

  // Files first: once the rows are gone we would lose the paths. Registrations stay (FK set null).
  const fileError = await deleteMediaFiles(supabase, (media ?? []) as MediaRow[]);
  if (fileError) {
    console.error("[admin] deleteEvent files", fileError);
    return { ok: false, error: "server" };
  }
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) {
    console.error("[admin] deleteEvent", error);
    return { ok: false, error: "server" };
  }
  invalidate(event.slug);
  return { ok: true };
}

// Media -----------------------------------------------------------------------------

const uuid = z.uuid();

async function eventSlug(supabase: NonNullable<Awaited<ReturnType<typeof staffOrNull>>>["supabase"], eventId: string) {
  const { data } = await supabase.from("events").select("slug").eq("id", eventId).maybeSingle();
  return data?.slug ?? null;
}

/** Called after the browser finished a resumable upload of an original (CLAUDE.md 6.7). */
export async function registerUpload(eventId: string, path: string, kind: "image" | "video"): Promise<Result> {
  const staff = await staffOrNull();
  const input = z
    .object({
      eventId: uuid,
      path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/),
      kind: z.enum(["image", "video"]),
    })
    .safeParse({ eventId, path, kind });
  if (!staff || !input.success || !path.startsWith(`${eventId}/`)) return { ok: false, error: "error" };

  const { supabase, user } = staff;
  const { data: last } = await supabase
    .from("media")
    .select("sort_order")
    .eq("event_id", eventId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("media").insert({
    event_id: eventId,
    kind,
    original_path: path,
    status: "pending",
    sort_order: (last?.sort_order ?? -1) + 1,
    created_by: user.id,
  });
  if (error) {
    console.error("[admin] registerUpload", error);
    return { ok: false, error: "error" };
  }
  return { ok: true };
}

export async function retryMedia(id: string): Promise<Result> {
  const staff = await staffOrNull();
  if (!staff || !uuid.safeParse(id).success) return { ok: false, error: "error" };
  const { error } = await staff.supabase
    .from("media")
    .update({ status: "pending", error: null, locked_at: null })
    .eq("id", id)
    .eq("status", "failed");
  return error ? { ok: false, error: "error" } : { ok: true };
}

export async function updateCaption(id: string, caption: { id?: string; en?: string; "zh-CN"?: string }): Promise<Result> {
  const staff = await staffOrNull();
  const parsed = i18nOptional(500).safeParse({ id: "", en: "", "zh-CN": "", ...caption });
  if (!staff || !uuid.safeParse(id).success || !parsed.success) return { ok: false, error: "error" };
  const { data, error } = await staff.supabase
    .from("media")
    .update({ caption_i18n: parsed.data })
    .eq("id", id)
    .select("event_id")
    .single();
  if (error || !data) return { ok: false, error: "error" };
  invalidate(await eventSlug(staff.supabase, data.event_id));
  return { ok: true };
}

export async function reorderMedia(eventId: string, orderedIds: string[]): Promise<Result> {
  const staff = await staffOrNull();
  if (!staff || !uuid.safeParse(eventId).success || !z.array(uuid).max(500).safeParse(orderedIds).success) {
    return { ok: false, error: "error" };
  }
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      staff.supabase.from("media").update({ sort_order: index }).eq("id", id).eq("event_id", eventId),
    ),
  );
  if (results.some((r) => r.error)) return { ok: false, error: "error" };
  invalidate(await eventSlug(staff.supabase, eventId));
  return { ok: true };
}

export async function setCover(eventId: string, mediaId: string): Promise<Result> {
  const staff = await staffOrNull();
  if (!staff || !uuid.safeParse(eventId).success || !uuid.safeParse(mediaId).success) return { ok: false, error: "error" };
  const { supabase } = staff;
  // The cover must be a ready image of the same event.
  const { data: media } = await supabase
    .from("media")
    .select("id")
    .eq("id", mediaId)
    .eq("event_id", eventId)
    .eq("kind", "image")
    .eq("status", "ready")
    .maybeSingle();
  if (!media) return { ok: false, error: "error" };
  const { error } = await supabase.from("events").update({ cover_media_id: mediaId }).eq("id", eventId);
  if (error) return { ok: false, error: "error" };
  invalidate(await eventSlug(supabase, eventId));
  return { ok: true };
}

export async function deleteMedia(id: string): Promise<Result> {
  const staff = await staffOrNull();
  if (!staff || !uuid.safeParse(id).success) return { ok: false, error: "error" };
  const { supabase } = staff;
  const { data: row } = await supabase.from("media").select("*").eq("id", id).maybeSingle();
  if (!row) return { ok: false, error: "error" };

  const fileError = await deleteMediaFiles(supabase, [row as MediaRow]);
  if (fileError) {
    console.error("[admin] deleteMedia files", fileError);
    return { ok: false, error: "error" };
  }
  // events.cover_media_id is cleared by the FK (on delete set null).
  const { error } = await supabase.from("media").delete().eq("id", id);
  if (error) return { ok: false, error: "error" };
  invalidate(await eventSlug(supabase, row.event_id));
  return { ok: true };
}
