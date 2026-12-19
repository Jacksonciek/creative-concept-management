// Inline <head> scripts that run before first paint. Kept out of "use client" modules: a
// client module's exports reach Server Components as client references, not as strings.

/**
 * Marks <html data-splash="on"> on every full page load (a refresh or a typed URL), when reduced
 * motion is off; internal navigation never re-runs this script and gets the page intro instead,
 * so the server-rendered splash (splash.tsx) shows from the first paint without a flash of
 * content or a hydration mismatch.
 */
export const SPLASH_BOOT_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.splash="on"}}catch(e){}`;

/**
 * Marks <html data-motion="on"> when motion is allowed. Reveal styles only hide content under
 * that flag, so without JS or with reduced motion everything renders in its final state
 * (CLAUDE.md 6.12 global rules).
 */
export const MOTION_BOOT_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.motion="on"}}catch(e){}`;
