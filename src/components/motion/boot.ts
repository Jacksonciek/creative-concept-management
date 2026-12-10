// Inline <head> scripts that run before first paint. Kept out of "use client" modules: a
// client module's exports reach Server Components as client references, not as strings.

export const SPLASH_SESSION_KEY = "ccm:splash-seen";

/**
 * Marks <html data-splash> only on the first page view of a browser session and when
 * reduced motion is off, so the server-rendered splash overlay (6.1) shows without a flash
 * of content and without a hydration mismatch.
 */
export const SPLASH_BOOT_SCRIPT = `try{if(!sessionStorage.getItem("${SPLASH_SESSION_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.splash="on"}}catch(e){}`;

/**
 * Marks <html data-motion="on"> when motion is allowed. Reveal styles only hide content under
 * that flag, so without JS or with reduced motion everything renders in its final state
 * (CLAUDE.md 6.12 global rules).
 */
export const MOTION_BOOT_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.motion="on"}}catch(e){}`;
