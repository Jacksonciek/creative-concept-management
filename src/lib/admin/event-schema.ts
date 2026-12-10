import { z } from "zod";

// Translatable field: Indonesian required (or optional for the whole field), en/zh-CN optional.
// Empty strings are dropped so the DB never stores "" translations (CLAUDE.md section 7).
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const i18nRequired = (max = 300) =>
  z.object({ id: z.string().trim().min(1, { error: "required" }).max(max), en: text(max), "zh-CN": text(max) });

export const i18nOptional = (max = 5000) =>
  z
    .object({ id: text(max), en: text(max), "zh-CN": text(max) })
    .transform((v) => (v.id ? { id: v.id, en: v.en, "zh-CN": v["zh-CN"] } : null));

const optionalText = (max = 300) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const count = z
  .union([z.literal(""), z.coerce.number().int({ error: "number" }).min(0, { error: "number" })])
  .optional()
  .transform((v) => (v === "" || v === undefined ? null : v));

const coordinate = (limit: number) =>
  z
    .union([z.literal(""), z.coerce.number().min(-limit, { error: "number" }).max(limit, { error: "number" })])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v));

const isoDate = z.iso.date({ error: "required" });

export const eventSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1, { error: "required" })
      .max(120)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: "slug" }),
    title: i18nRequired(200),
    summary: i18nOptional(500),
    description: i18nOptional(5000),
    eventTypeId: z.uuid().or(z.literal("")).transform((v) => v || null),
    cityId: z.uuid().or(z.literal("")).transform((v) => v || null),
    scopeIds: z.array(z.uuid()).default([]),
    venueName: optionalText(),
    venueAddress: optionalText(500),
    venueLat: coordinate(90),
    venueLng: coordinate(180),
    mapUrl: z
      .string()
      .trim()
      .max(2000)
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^https:\/\/\S+$/.test(v), { error: "url" }),
    startDate: isoDate,
    endDate: isoDate,
    clientName: optionalText(),
    visitorsCount: count,
    exhibitorsCount: count,
    boothCount: count,
    isPublished: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    registrationOpen: z.boolean().default(false),
  })
  .refine((e) => e.endDate >= e.startDate, { path: ["endDate"], error: "dates" })
  .refine((e) => (e.venueLat === null) === (e.venueLng === null), { path: ["venueLng"], error: "coordinates" });

export type EventFormInput = z.input<typeof eventSchema>;
export type EventFormOutput = z.output<typeof eventSchema>;

/** Maps validated form output to `events` columns. */
export function toEventColumns(e: EventFormOutput) {
  return {
    slug: e.slug,
    title_i18n: e.title,
    summary_i18n: e.summary,
    description_i18n: e.description,
    event_type_id: e.eventTypeId,
    city_id: e.cityId,
    venue_name: e.venueName,
    venue_address: e.venueAddress,
    venue_lat: e.venueLat,
    venue_lng: e.venueLng,
    map_url: e.mapUrl,
    start_date: e.startDate,
    end_date: e.endDate,
    client_name: e.clientName,
    visitors_count: e.visitorsCount,
    exhibitors_count: e.exhibitorsCount,
    booth_count: e.boothCount,
    is_published: e.isPublished,
    is_featured: e.isFeatured,
    registration_open: e.registrationOpen,
  };
}
