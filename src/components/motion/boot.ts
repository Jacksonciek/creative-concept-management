// Inline <head> scripts that run before first paint. Kept out of "use client" modules: a
// client module's exports reach Server Components as client references, not as strings.

export const SPLASH_SESSION_KEY = "ccm:splash-seen";

export const INTRO_SESSION_KEY = "ccm:intro-seen";

/** True on the home page of any locale (/, /en, /zh-CN). */
const HOME_TEST = `/^\\/(en|zh-CN)?\\/?$/.test(location.pathname)`;

/**
 * Home page: marks <html data-intro="on"> for the brand intro (components/home/brand-intro.tsx)
 * once per session instead of the splash. Other pages: <html data-splash> on the first page
 * view of a session. Both only when reduced motion is off and before first paint, so the
 * server-rendered overlays show without a flash of content or a hydration mismatch.
 */
export const SPLASH_BOOT_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement.dataset;if(${HOME_TEST}){if(!sessionStorage.getItem("${INTRO_SESSION_KEY}")){d.intro="on";sessionStorage.setItem("${SPLASH_SESSION_KEY}","1")}}else if(!sessionStorage.getItem("${SPLASH_SESSION_KEY}")){d.splash="on"}}}catch(e){}`;

/**
 * Marks <html data-motion="on"> when motion is allowed. Reveal styles only hide content under
 * that flag, so without JS or with reduced motion everything renders in its final state
 * (CLAUDE.md 6.12 global rules).
 */
export const MOTION_BOOT_SCRIPT = `try{if(!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.motion="on"}}catch(e){}`;
