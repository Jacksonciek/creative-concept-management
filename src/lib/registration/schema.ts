import { z } from "zod";
import { locales } from "@/i18n/routing";
import { normalizeWhatsApp } from "@/lib/whatsapp";

/** Bump when the consent wording changes (included in the notification email). */
export const CONSENT_VERSION = "2026-12-draft";

// Error messages are message keys under Form.errors (translated in the form).
const required = (max = 200) => z.string().trim().min(1, { error: "required" }).max(max, { error: "tooLong" });
const optional = (max = 200) =>
  z
    .string()
    .trim()
    .max(max, { error: "tooLong" })
    .optional()
    .transform((v) => (v ? v : undefined));

const whatsapp = z
  .string()
  .trim()
  .min(1, { error: "required" })
  .refine((v) => normalizeWhatsApp(v) !== null, { error: "whatsapp" })
  .transform((v) => normalizeWhatsApp(v) as string);

const email = z
  .string()
  .trim()
  .max(320)
  .optional()
  .transform((v) => (v ? v : undefined))
  .pipe(z.email({ error: "email" }).optional());

/** Booth registration for an upcoming event (owner point 11). */
export const boothSchema = z.object({
  fullName: required(),
  company: required(),
  whatsapp,
  email,
  category: optional(),
  boothCode: optional(20),
  message: optional(2000),
  consent: z.literal(true, { error: "consent" }),
});

export type BoothInput = z.input<typeof boothSchema>;

/** Fields the server needs on top of the form fields. */
export const envelopeSchema = z.object({
  eventSlug: z.string().min(1).max(120),
  locale: z.enum(locales),
  turnstileToken: z.string().min(1, { error: "captcha" }).max(4096),
  // Honeypot: real users never fill it.
  website: z.string().max(0).optional(),
});

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: "captcha" | "server" | "noEvent" | "invalid" | "boothTaken"; fieldErrors?: Record<string, string> };
