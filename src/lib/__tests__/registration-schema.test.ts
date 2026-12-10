import { describe, expect, it } from "vitest";
import { clientSchema, envelopeSchema, exhibitorSchema, visitorSchema } from "@/lib/registration/schema";

describe("visitor schema", () => {
  it("accepts the minimum fields and normalizes WhatsApp", () => {
    const r = visitorSchema.parse({ fullName: " Budi ", whatsapp: "0812 3456 7890", consent: true, event: "expo" });
    expect(r).toMatchObject({ fullName: "Budi", whatsapp: "6281234567890" });
    expect(r.email).toBeUndefined();
  });

  it("requires consent and a valid WhatsApp number", () => {
    const r = visitorSchema.safeParse({ fullName: "Budi", whatsapp: "123", consent: false, event: "expo" });
    expect(r.success).toBe(false);
    const issues = Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join("."), i.message]));
    expect(issues).toMatchObject({ whatsapp: "whatsapp", consent: "consent" });
  });

  it("validates optional email only when present", () => {
    const base = { fullName: "Budi", whatsapp: "081234567890", consent: true, event: "expo" };
    expect(visitorSchema.safeParse({ ...base, email: "" }).success).toBe(true);
    expect(visitorSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
  });
});

describe("exhibitor and client schemas", () => {
  it("requires company for exhibitors", () => {
    const r = exhibitorSchema.safeParse({ fullName: "A", whatsapp: "081234567890", consent: true, event: "x" });
    expect(r.success).toBe(false);
  });

  it("accepts a client request without an event", () => {
    expect(clientSchema.safeParse({ fullName: "A", whatsapp: "081234567890", consent: true }).success).toBe(true);
  });
});

describe("envelope", () => {
  it("rejects a filled honeypot and unknown locales", () => {
    const ok = { intent: "visitor", locale: "zh-CN", turnstileToken: "t", website: "" };
    expect(envelopeSchema.safeParse(ok).success).toBe(true);
    expect(envelopeSchema.safeParse({ ...ok, website: "spam" }).success).toBe(false);
    expect(envelopeSchema.safeParse({ ...ok, locale: "zh-TW" }).success).toBe(false);
  });
});
