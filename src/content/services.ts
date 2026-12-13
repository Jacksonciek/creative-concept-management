/** The services CCM offers, in display order (copy in messages: Services.items.<key>). */
export const SERVICE_KEYS = ["expo", "booth", "venue", "rundown", "private", "b2b"] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

/** 24 x 24 stroke icon per service (SVG path data), used as SVG and on canvas (Path2D). */
export const SERVICE_ICONS: Record<ServiceKey, string> = {
  expo: "M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6",
  booth: "M4 20V8h16v12M4 8l2-4h12l2 4M9 12h6M12 12v8",
  venue: "M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  rundown: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  private: "M7 3v8a3 3 0 0 0 6 0V3M10 3v18M17 3c-1.7 1.3-2.5 3.3-2.5 6 0 2 .8 3 2.5 3V21",
  b2b: "M16 11a4 4 0 1 0-8 0M3 21a6 6 0 0 1 9-5.2A6 6 0 0 1 21 21M12 7V3",
};
