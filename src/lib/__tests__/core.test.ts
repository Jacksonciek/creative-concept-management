import { describe, expect, it } from "vitest";
import { events } from "@/content/events";
import { floorPlans } from "@/content/booths";
import { compareNewestFirst, eventPhase, todayInJakarta } from "@/lib/events/phase";
import { normalizeWhatsApp, whatsAppLink } from "@/lib/whatsapp";

describe("todayInJakarta", () => {
  it("uses the Jakarta date, not UTC", () => {
    // 2026-12-10 18:30 UTC is 2026-12-11 01:30 in Jakarta (UTC+7).
    expect(todayInJakarta(new Date("2026-12-10T18:30:00Z"))).toBe("2026-12-11");
    expect(todayInJakarta(new Date("2026-12-10T16:59:00Z"))).toBe("2026-12-10");
  });
});

describe("eventPhase", () => {
  it("derives the phase from dates", () => {
    const e = (startDate: string, endDate: string) => ({ startDate, endDate, year: 2026 });
    expect(eventPhase(e("2026-12-11", "2026-12-12"), "2026-12-10")).toBe("upcoming");
    expect(eventPhase(e("2026-12-10", "2026-12-10"), "2026-12-10")).toBe("ongoing");
    expect(eventPhase(e("2026-12-08", "2026-12-12"), "2026-12-10")).toBe("ongoing");
    expect(eventPhase(e("2026-12-01", "2026-12-09"), "2026-12-10")).toBe("past");
  });

  it("falls back to the year when dates are not confirmed", () => {
    expect(eventPhase({ year: 2027 }, "2026-12-10")).toBe("upcoming");
    expect(eventPhase({ year: 2026 }, "2026-12-10")).toBe("past");
    expect(eventPhase({ year: 2023 }, "2026-12-10")).toBe("past");
  });
});

describe("event content", () => {
  it("has unique slugs", () => {
    const slugs = events.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has exactly one featured event, and it is upcoming", () => {
    const featured = events.filter((e) => e.featured);
    expect(featured).toHaveLength(1);
    expect(eventPhase(featured[0], "2026-12-11")).toBe("upcoming");
  });

  it("keeps end dates on or after start dates", () => {
    for (const e of events) if (e.startDate && e.endDate) expect(e.endDate >= e.startDate).toBe(true);
  });

  it("sorts newest first", () => {
    const sorted = [...events].sort(compareNewestFirst);
    expect(sorted[0].slug).toBe("centre-point-education-expo-2027");
  });

  it("only opens registration where a floor plan exists", () => {
    for (const e of events.filter((x) => x.registrationOpen)) {
      expect(floorPlans.some((p) => p.eventSlug === e.slug)).toBe(true);
    }
  });

  it("has unique booth codes per plan and a brand only on sold booths", () => {
    for (const plan of floorPlans) {
      const codes = plan.booths.map((b) => b.code);
      expect(new Set(codes).size).toBe(codes.length);
      for (const b of plan.booths) expect(Boolean(b.brand)).toBe(b.status === "sold");
    }
  });
});

describe("whatsapp", () => {
  it("normalizes Indonesian numbers to international digits", () => {
    expect(normalizeWhatsApp("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("812 3456 7890")).toBe("6281234567890");
    expect(normalizeWhatsApp("12")).toBeNull();
  });
  it("builds a plain wa.me link with no text parameter", () => {
    expect(whatsAppLink("0812-3456-7890")).toBe("https://wa.me/6281234567890");
  });
});
