import { z } from "zod";
import { locales } from "@/i18n/routing";
import { normalizeWhatsApp } from "@/lib/whatsapp";

/** Bump when the consent wording changes (stored as registrations.consent_version). */
export const CONSENT_VERSION = "2026-12-draft";

export const INTENTS = ["visitor", "exhibitor", "client"] as const;
export type Intent = (typeof INTENTS)[number];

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

const email = (isRequired: boolean) =>
  isRequired
    ? z.string().trim().min(1, { error: "required" }).max(320).pipe(z.email({ error: "email" }))
    : z
        .string()
        .trim()
        .max(320)
        .optional()
        .transform((v) => (v ? v : undefined))
        .pipe(z.email({ error: "email" }).optional());

const common = {
  fullName: required(),
  whatsapp,
  consent: z.literal(true, { error: "consent" }),
};

export const visitorSchema = z.object({
  ...common,
  email: email(false),
  city: optional(),
  event: required(120),
});

export const exhibitorSchema = z.object({
  ...common,
  company: required(),
  category: optional(),
  email: email(false),
  event: required(120),
  boothCode: optional(20),
  message: optional(4000),
});

export const clientSchema = z.object({
  ...common,
  company: optional(),
  email: email(false),
  eventType: optional(80),
  city: optional(),
  approximateDate: optional(80),
  message: optional(4000),
});

export const schemas = { visitor: visitorSchema, exhibitor: exhibitorSchema, client: clientSchema } as const;

export type RegistrationInput<I extends Intent> = z.input<(typeof schemas)[I]>;

/** Fields the server needs on top of the form fields. */
export const envelopeSchema = z.object({
  intent: z.enum(INTENTS),
  locale: z.enum(locales),
  turnstileToken: z.string().min(1, { error: "captcha" }).max(4096),
  // Honeypot: real users never fill it.
  website: z.string().max(0).optional(),
});

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: "captcha" | "server" | "noEvent" | "invalid"; fieldErrors?: Record<string, string> };
