import { describe, expect, it } from "vitest";
import { eventSchema, toEventColumns } from "@/lib/admin/event-schema";

const valid = {
  slug: "expo-medan-2027",
  title: { id: "Expo Medan 2027", en: "", "zh-CN": "" },
  summary: { id: "", en: "", "zh-CN": "" },
  description: { id: "Deskripsi", en: "Description", "zh-CN": "" },
  eventTypeId: "",
  cityId: "",
  scopeIds: [],
  venueLat: "",
  venueLng: "",
  mapUrl: "",
  startDate: "2027-03-12",
  endDate: "2027-03-14",
  visitorsCount: "",
  exhibitorsCount: "120",
  boothCount: "",
  isPublished: true,
};

describe("eventSchema", () => {
  it("publishes with Indonesian only and drops empty translations", () => {
    const out = eventSchema.parse(valid);
    expect(out.title).toEqual({ id: "Expo Medan 2027", en: undefined, "zh-CN": undefined });
    expect(out.summary).toBeNull();
    expect(out.description).toMatchObject({ id: "Deskripsi", en: "Description" });
    expect(out.exhibitorsCount).toBe(120);
    expect(out.visitorsCount).toBeNull();
    expect(JSON.parse(JSON.stringify(toEventColumns(out).title_i18n))).toEqual({ id: "Expo Medan 2027" });
  });

  it("rejects bad slugs, reversed dates, http map links and half coordinates", () => {
    const errors = (input: object) =>
      eventSchema.safeParse({ ...valid, ...input }).error?.issues.map((i) => `${i.path.join(".")}:${i.message}`);
    expect(errors({ slug: "Expo Medan" })).toContain("slug:slug");
    expect(errors({ endDate: "2027-03-01" })).toContain("endDate:dates");
    expect(errors({ mapUrl: "http://maps.example.com" })).toContain("mapUrl:url");
    expect(errors({ venueLat: "3.59" })).toContain("venueLng:coordinates");
    expect(errors({ title: { id: " " } })).toContain("title.id:required");
  });
});
