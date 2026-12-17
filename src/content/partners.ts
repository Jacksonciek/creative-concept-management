/**
 * Brands CCM has worked with, shown as logo rows on the home page and as a grid on /partners.
 * Maintained in code: put the file in public/partners/ and add a line here (only with the
 * brand's permission, CLAUDE.md 9.7).
 *
 * PLACEHOLDER: no logos have been supplied yet, so both places show empty rounded tiles.
 */
export type Partner = { name: string; logo: string; width: number; height: number };

export const partners: Partner[] = [];

/** How many empty tiles stand in while `partners` is empty. */
export const PLACEHOLDER_PARTNERS = 30;
