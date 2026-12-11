/**
 * Every event Creative Concept Management has run or will run. Maintained in code by the
 * developer (owner decision, 2026-12-11): there is no admin and the database only stores
 * photos (bucket `event-media/<slug>/`).
 *
 * Source: the owner's list of 2026-12-11. Duplicate lines in that list (Cambridge City Square
 * 1-14 Sep 2025, Gandaria City 22-28 Sep 2025, Puri Indah Mall 8-14 and 16-21 Sep 2025) are
 * kept once. Cities of the malls are filled in from the mall names; flagship dates that were
 * not given are left out (`year` only) instead of guessed.
 */

export type CityKey = "medan" | "batam" | "jakarta" | "tangerang";

/**
 * expo: a show CCM organises from concept to closing.
 * booth: CCM partners with the mall/venue, designs, builds and runs a brand booth.
 * managed: CCM runs the rundown and provides the venue (private and B2B events).
 */
export type EventKind = "expo" | "booth" | "managed";

export type EventCategory =
  | "education"
  | "property"
  | "travel"
  | "mallBooth"
  | "boothBuild"
  | "privateDinner"
  | "grandOpening"
  | "openHouse";

export type CcmEvent = {
  slug: string;
  /** Proper names are not translated. */
  title: string;
  /** Optional sub-title, e.g. the theme of a booth activation. */
  subtitle?: string;
  kind: EventKind;
  category: EventCategory;
  venue?: string;
  city?: CityKey;
  year: number;
  /** YYYY-MM-DD, Asia/Jakarta. Omitted when the EO has not confirmed the dates yet. */
  startDate?: string;
  endDate?: string;
  /** Shown on the home page "top events" rail. */
  highlight?: boolean;
  /** The landing hero event. Only one. */
  featured?: boolean;
  /** Booth registration is open (needs a floor plan in booths.ts). */
  registrationOpen?: boolean;
  /** Has a long description in messages (EventCopy.<slug>). */
  hasCopy?: boolean;
  /** Placeholder until the EO confirms the details. */
  tbc?: boolean;
};

export const events: CcmEvent[] = [
  // Flagship shows --------------------------------------------------------------------------
  {
    slug: "centre-point-education-expo-2027",
    title: "Centre Point Education Expo 2027",
    kind: "expo",
    category: "education",
    venue: "Centre Point Mall Medan",
    city: "medan",
    year: 2027,
    featured: true,
    highlight: true,
    registrationOpen: true,
    hasCopy: true,
    tbc: true,
  },
  {
    slug: "astindo-wander-fair-2026",
    title: "Astindo Wander Fair 2026",
    kind: "expo",
    category: "travel",
    year: 2026,
    highlight: true,
    hasCopy: true,
  },
  {
    slug: "astindo-travel-fair-2025",
    title: "Astindo Travel Fair 2025",
    kind: "expo",
    category: "travel",
    year: 2025,
    highlight: true,
    hasCopy: true,
  },
  {
    slug: "centre-point-education-expo-2025",
    title: "Centre Point Education Expo 2025",
    kind: "expo",
    category: "education",
    venue: "Centre Point Mall Medan",
    city: "medan",
    year: 2025,
    startDate: "2025-02-19",
    endDate: "2025-02-23",
    highlight: true,
    hasCopy: true,
  },
  {
    slug: "malaysia-property-expo-2024",
    title: "Malaysia Property Expo 2024",
    kind: "expo",
    category: "property",
    year: 2024,
    highlight: true,
    hasCopy: true,
  },
  {
    slug: "centre-point-education-expo-2024",
    title: "Centre Point Education Expo 2024",
    kind: "expo",
    category: "education",
    venue: "Centre Point Mall Medan",
    city: "medan",
    year: 2024,
    highlight: true,
    hasCopy: true,
  },
  {
    slug: "mini-education-expo-2023",
    title: "Mini Education Expo 2023",
    kind: "expo",
    category: "education",
    year: 2023,
    hasCopy: true,
  },
  {
    slug: "centre-point-education-expo-2023",
    title: "Centre Point Education Expo 2023",
    kind: "expo",
    category: "education",
    venue: "Centre Point Mall Medan",
    city: "medan",
    year: 2023,
    highlight: true,
    hasCopy: true,
  },

  // Mall and retail booths -------------------------------------------------------------------
  booth("Living World Alam Sutera", "tangerang", "2025-10-21", "2025-10-27"),
  booth("Brastagi Supermarket Tiara", "medan", "2025-10-20", "2025-10-26"),
  booth("Mall of Indonesia", "jakarta", "2025-10-13", "2025-10-19"),
  booth("Centre Point Mall Medan", "medan", "2025-09-29", "2025-10-05"),
  booth("Gandaria City", "jakarta", "2025-09-22", "2025-09-28"),
  booth("Puri Indah Mall", "jakarta", "2025-09-16", "2025-09-21"),
  booth("Puri Indah Mall", "jakarta", "2025-09-08", "2025-09-14"),
  booth("Cambridge City Square", "medan", "2025-09-01", "2025-09-14"),
  booth("Grand Indonesia", "jakarta", "2025-08-19", "2025-08-24"),
  booth("Central Park", "jakarta", "2025-08-11", "2025-08-17"),
  booth("Grand Batam Mall", "batam", "2025-08-04", "2025-08-10"),
  booth("Puri Indah Mall", "jakarta", "2025-07-14", "2025-07-20"),
  booth("Gandaria City", "jakarta", "2025-07-07", "2025-07-13"),
  booth("Living World Alam Sutera", "tangerang", "2025-06-03", "2025-06-09"),
  booth("Lippo Mall Puri", "jakarta", "2025-05-27", "2025-06-01"),
  booth("Cambridge City Square", "medan", "2025-04-14", "2025-04-20"),
  booth("Sun Plaza", "medan", "2025-03-10", "2025-03-16"),
  booth("Brastagi Supermarket Cemara Asri", "medan", "2025-02-03", "2025-02-09"),
  booth("Cambridge City Square", "medan", "2025-01-13", "2025-01-19", "Estilo Lunaria Fest"),
  booth("Brastagi Supermarket Cemara Asri", "medan", "2024-12-09", "2024-12-15"),
  {
    slug: "booth-jesselton-courtyard",
    title: "Jesselton Courtyard",
    kind: "booth",
    category: "boothBuild",
    year: 2025,
    tbc: true,
  },
  {
    slug: "booth-bojaidu-residences",
    title: "Bojaidu Residences",
    kind: "booth",
    category: "boothBuild",
    year: 2025,
    tbc: true,
  },

  // Rundown and venue (private and B2B) -------------------------------------------------------
  managed("open-house-2025-04-19", "Open House", "openHouse", "2025-04-19"),
  managed("open-house-2025-02-18", "Open House", "openHouse", "2025-02-18"),
  managed("grand-opening-2025-02-09", "Grand Opening", "grandOpening", "2025-02-09"),
  managed("private-dinner-gathering-2025-01-20", "Private Dinner Gathering", "privateDinner", "2025-01-20"),
  managed("private-dinner-gathering-2024-12-17", "Private Dinner Gathering", "privateDinner", "2024-12-17"),
  managed(
    "private-dinner-gathering-2024-02-11",
    "Private Dinner Gathering",
    "privateDinner",
    "2024-02-11",
    "Feng Shui Talk",
  ),
];

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function booth(venue: string, city: CityKey, startDate: string, endDate: string, subtitle?: string): CcmEvent {
  return {
    slug: `booth-${slugify(venue)}-${startDate}`,
    title: venue,
    subtitle,
    kind: "booth",
    category: "mallBooth",
    venue,
    city,
    year: Number(startDate.slice(0, 4)),
    startDate,
    endDate,
  };
}

function managed(slug: string, title: string, category: EventCategory, date: string, subtitle?: string): CcmEvent {
  return {
    slug,
    title,
    subtitle,
    kind: "managed",
    category,
    year: Number(date.slice(0, 4)),
    startDate: date,
    endDate: date,
  };
}

export function getEvent(slug: string) {
  return events.find((e) => e.slug === slug);
}

export const cities: CityKey[] = ["medan", "jakarta", "batam", "tangerang"];
