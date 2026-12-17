/**
 * Hand-over between the splash and the home corridor (brand-intro.tsx). The corridor reports how
 * far it has loaded and sets `open`; the splash waits for it and calls `open`, which bursts the
 * corridor out of the black screen through a ripple.
 */
export const splashBus: { progress: number; open: (() => void) | null } = { progress: 0, open: null };
