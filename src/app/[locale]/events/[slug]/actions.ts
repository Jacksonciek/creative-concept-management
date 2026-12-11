"use server";

import { headers } from "next/headers";
import { getEvent } from "@/content/events";
import { getFloorPlan } from "@/content/booths";
import { eventPhase, todayInJakarta } from "@/lib/events/phase";
import { boothSchema, CONSENT_VERSION, envelopeSchema, type SubmitResult } from "@/lib/registration/schema";
import { verifyTurnstile } from "@/lib/registration/turnstile";
import { emailBoothRegistration } from "@/lib/registration/notify";

/**
 * Booth registration (owner point 11): Zod validation, honeypot, Turnstile, then an email to
 * the EO via Resend. Nothing is stored. The browser then opens a plain WhatsApp chat.
 */
export async function submitBoothRegistration(envelope: unknown, fields: unknown): Promise<SubmitResult> {
  const env = envelopeSchema.safeParse(envelope);
  if (!env.success) {
    // A filled honeypot looks like success to the bot but sends nothing.
    const isBot = env.error.issues.some((i) => i.path[0] === "website");
    return isBot ? { ok: true } : { ok: false, error: "captcha" };
  }
  const { eventSlug, locale, turnstileToken } = env.data;

  const parsed = boothSchema.safeParse(fields);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "invalid", fieldErrors };
  }

  const event = getEvent(eventSlug);
  if (!event || !event.registrationOpen || eventPhase(event, todayInJakarta()) === "past") {
    return { ok: false, error: "noEvent" };
  }

  const boothCode = parsed.data.boothCode?.toUpperCase();
  if (boothCode) {
    const booth = getFloorPlan(eventSlug)?.booths.find((b) => b.code === boothCode);
    if (booth && booth.status !== "available") return { ok: false, error: "boothTaken" };
  }

  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!(await verifyTurnstile(turnstileToken, ip))) return { ok: false, error: "captcha" };

  const sent = await emailBoothRegistration({
    ...parsed.data,
    boothCode,
    event: event.title,
    locale,
    consentVersion: CONSENT_VERSION,
  });
  return sent ? { ok: true } : { ok: false, error: "server" };
}
