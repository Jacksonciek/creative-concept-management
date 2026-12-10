import { describe, expect, it } from "vitest";
import { eventPhase, selectHeroEvent, todayInJakarta } from "@/lib/events/phase";
import { isMissingTranslation, localize } from "@/lib/i18n-text";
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
    expect(eventPhase("2026-12-11", "2026-12-12", "2026-12-10")).toBe("upcoming");
    expect(eventPhase("2026-12-10", "2026-12-10", "2026-12-10")).toBe("ongoing");
    expect(eventPhase("2026-12-08", "2026-12-12", "2026-12-10")).toBe("ongoing");
    expect(eventPhase("2026-12-01", "2026-12-09", "2026-12-10")).toBe("past");
  });
});

describe("selectHeroEvent", () => {
  const base = { is_published: true, is_featured: false };
  const today = "2026-12-10";

  it("prefers the earliest featured upcoming/ongoing event", () => {
    const events = [
      { ...base, id: "a", start_date: "2027-01-01", end_date: "2027-01-02" },
      { ...base, id: "b", start_date: "2027-03-01", end_date: "2027-03-02", is_featured: true },
      { ...base, id: "c", start_date: "2027-02-01", end_date: "2027-02-02", is_featured: true },
    ];
    expect(selectHeroEvent(events, today)?.id).toBe("c");
  });

  it("falls back to the nearest upcoming/ongoing event, keeping ongoing ones", () => {
    const events = [
      { ...base, id: "future", start_date: "2027-01-01", end_date: "2027-01-02" },
      { ...base, id: "ongoing", start_date: "2026-12-09", end_date: "2026-12-11" },
      { ...base, id: "past", start_date: "2026-11-01", end_date: "2026-11-02", is_featured: true },
    ];
    expect(selectHeroEvent(events, today)?.id).toBe("ongoing");
  });

  it("ignores unpublished events and returns null when nothing qualifies", () => {
    const events = [
      { ...base, id: "draft", start_date: "2027-01-01", end_date: "2027-01-01", is_published: false },
    ];
    expect(selectHeroEvent(events, today)).toBeNull();
  });
});

describe("localize", () => {
  const text = { id: "Halo", en: "Hello" };
  it("falls back requested -> en -> id", () => {
    expect(localize(text, "zh-CN")).toBe("Hello");
    expect(localize({ id: "Halo" }, "zh-CN")).toBe("Halo");
    expect(localize({ id: "Halo", en: "  " }, "en")).toBe("Halo");
    expect(localize(text, "id")).toBe("Halo");
    expect(localize(null, "en")).toBe("");
  });
  it("flags missing translations", () => {
    expect(isMissingTranslation(text, "zh-CN")).toBe(true);
    expect(isMissingTranslation(text, "en")).toBe(false);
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
