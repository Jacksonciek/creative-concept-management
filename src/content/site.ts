/**
 * Company facts used across the site (contact, office, founding year).
 * Values marked PLACEHOLDER are waiting for the EO (CLAUDE.md section 9).
 */
export const site = {
  name: "Creative Concept Management",
  shortName: "CCM",
  /** The first event (Centre Point Education Expo 2023) was prepared in 2022. */
  foundingYear: 2022,
  contact: {
    /** PLACEHOLDER: international digits, no "+" (wa.me format). */
    whatsapp: "6281200000000",
    /** PLACEHOLDER */
    email: "hello@creativeconceptmanagement.com",
  },
  office: {
    /** Google Maps place the owner linked (2026-12-11). Street address still to confirm. */
    name: "Creative Concept Management",
    city: "Medan",
    region: "Sumatera Utara",
    country: "ID",
    lat: 3.576326,
    lng: 98.682053,
    mapsUrl: "https://maps.app.goo.gl/YybEJf1SQb2w1ymR8",
  },
  /** PLACEHOLDER: add real profiles when the EO provides them. Empty values are hidden. */
  socials: {
    instagram: "",
    tiktok: "",
    linkedin: "",
  },
} as const;

export function mapEmbedUrl(lat: number, lng: number, zoom = 16) {
  // Keyless Google Maps embed. Loaded lazily inside an iframe on the contact page only.
  return `https://maps.google.com/maps?q=${lat},${lng}&z=${zoom}&output=embed`;
}
