import { describe, expect, it } from "vitest";
import { boothSchema, envelopeSchema } from "@/lib/registration/schema";

const base = { fullName: " Budi ", company: "Brand A", whatsapp: "0812 3456 7890", consent: true };

describe("booth schema", () => {
  it("accepts the minimum fields and normalizes WhatsApp", () => {
    const r = boothSchema.parse(base);
    expect(r).toMatchObject({ fullName: "Budi", whatsapp: "6281234567890" });
    expect(r.email).toBeUndefined();
    expect(r.boothCode).toBeUndefined();
  });

  it("requires company, consent and a valid WhatsApp number", () => {
    const r = boothSchema.safeParse({ ...base, company: "", whatsapp: "123", consent: false });
    expect(r.success).toBe(false);
    const issues = Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));
    expect(issues).toMatchObject({ company: "required", whatsapp: "whatsapp", consent: "consent" });
  });

  it("validates optional email only when present", () => {
    expect(boothSchema.safeParse({ ...base, email: "" }).success).toBe(true);
    expect(boothSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  });
});

describe("envelope", () => {
  it("rejects a filled honeypot and unknown locales", () => {
    const ok = { eventSlug: "centre-point-education-expo-2027", locale: "zh-CN", turnstileToken: "t", website: "" };
    expect(envelopeSchema.safeParse(ok).success).toBe(true);
    expect(envelopeSchema.safeParse({ ...ok, website: "spam" }).success).toBe(false);
    expect(envelopeSchema.safeParse({ ...ok, locale: "zh-TW" }).success).toBe(false);
  });
});
