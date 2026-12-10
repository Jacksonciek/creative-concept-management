/**
 * Partner / client logos (CLAUDE.md 6.12.10). Static files in public/partners/.
 * Only add a logo after permission to show it is confirmed (CLAUDE.md 9.7).
 */
export type Partner = {
  name: string; // accessible name, used as alt text
  logo: string; // path under /public, e.g. "/partners/acme.svg"
  width: number;
  height: number;
};

export const partners: Partner[] = [];
