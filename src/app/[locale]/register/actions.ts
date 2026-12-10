"use server";

import { headers } from "next/headers";
import { CONSENT_VERSION, envelopeSchema, schemas, type SubmitResult } from "@/lib/registration/schema";
import { verifyTurnstile } from "@/lib/registration/turnstile";
import { notifyStaff } from "@/lib/registration/notify";
import { createServiceClient } from "@/lib/supabase/service";

type RegistrationFields = {
  fullName: string;
  whatsapp: string;
  event?: string;
  email?: string;
  company?: string;
  city?: string;
  category?: string;
  boothCode?: string;
  eventType?: string;
  approximateDate?: string;
  message?: string;
};

/**
 * Registration submit (CLAUDE.md 6.5): Zod validation, honeypot, Turnstile, then insert with
 * the service role. Anonymous users have no direct database access to `registrations`.
 */
export async function submitRegistration(envelope: unknown, fields: unknown): Promise<SubmitResult> {
  const env = envelopeSchema.safeParse(envelope);
  if (!env.success) {
    // A filled honeypot looks like success to the bot but stores nothing.
    const isBot = env.error.issues.some((i) => i.path[0] === "website");
    return isBot ? { ok: true } : { ok: false, error: "captcha" };
  }
  const { intent, locale, turnstileToken } = env.data;

  const parsed = schemas[intent].safeParse(fields);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "invalid", fieldErrors };
  }

  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!(await verifyTurnstile(turnstileToken, ip))) return { ok: false, error: "captcha" };

  // Every intent's output fits this shape; fields an intent does not have stay undefined.
  const data: RegistrationFields = parsed.data;
  const supabase = createServiceClient();

  let eventId: string | null = null;
  if (intent !== "client") {
    const { data: event, error } = await supabase
      .from("events_public")
      .select("id, registration_open, phase")
      .eq("slug", data.event ?? "")
      .maybeSingle();
    if (error) {
      console.error("[register] event lookup failed", error);
      return { ok: false, error: "server" };
    }
    if (!event || !event.registration_open || event.phase === "past") return { ok: false, error: "noEvent" };
    eventId = event.id;
  }

  const { data: row, error } = await supabase
    .from("registrations")
    .insert({
      intent,
      locale,
      event_id: eventId,
      full_name: data.fullName,
      whatsapp: data.whatsapp,
      email: data.email ?? null,
      company: data.company ?? null,
      city: data.city ?? null,
      category: data.category ?? null,
      booth_code: data.boothCode?.toUpperCase() ?? null,
      event_type_interest: data.eventType ?? null,
      approximate_date: data.approximateDate ?? null,
      message: data.message ?? null,
      consent_at: new Date().toISOString(),
      consent_version: CONSENT_VERSION,
    })
    .select("id")
    .single();

  if (error || !row) {
    console.error("[register] insert failed", error);
    return { ok: false, error: "server" };
  }

  await notifyStaff({ id: row.id, intent, fullName: data.fullName, event: data.event });
  return { ok: true };
}
