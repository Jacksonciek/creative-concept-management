"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { locales } from "@/i18n/routing";

/**
 * Page intro (frames intro_every_pages/001-011, ref. tibdigital.com contact/projects), in our
 * blues and compressed to about 0.6 s (owner requests of 2026-12-18 and 2026-12-19):
 *   rise    the page blurs and sinks into the dark, a one-line tagline appears, and a glow climbs
 *           from the bottom until colour fills the screen (the new route is requested meanwhile);
 *   fade    the colour fades back into the dark base (it does not slide away);
 *   reveal  the dark lifts and the new page comes into focus, from blurred to sharp, with a soft
 *           glow along the top.
 * Frame notes:
 *   001     the page as it is;
 *   002-003 the page dims, a one-line tagline appears centred, a glow starts at the bottom;
 *   004-007 the glow rises until colour fills the screen (the route changes behind it);
 *   008     the colour lifts up and away, darker at the bottom first;
 *   009     a moment of the plain dark base;
 *   010-011 the new page appears with a soft glow along the top that fades.
 * Plays on every internal link click, without waiting (owner point 16): the dim and the glow start
 * on the click, the new route is requested while the glow is still rising, and the colour lifts as
 * soon as it has covered the screen and the new page is there. Links are prefetched when the
 * pointer comes near them. Skippable (button, Escape). Under reduced motion the browser navigates
 * normally. Back/forward stay native.
 */

const TAGLINE_KEYS = ["events", "booths", "partners", "services", "about", "contact", "privacy"] as const;
type TaglineKey = (typeof TAGLINE_KEYS)[number] | "home";
type Stage = "rise" | "fade" | "reveal" | null;

/** The route is requested this long after the click, while the glow is rising. */
const PUSH_MS = 60;
/** Time for the glow to cover the screen (globals.css, .intro-glow). */
const COVER_MS = 230;
const FADE_MS = 130;
const REVEAL_MS = 220;
const MAX_WAIT_MS = 4000;

function taglineKeyFor(pathname: string): TaglineKey {
  const parts = pathname.split("/").filter(Boolean);
  if ((locales as readonly string[]).includes(parts[0] ?? "")) parts.shift();
  const first = parts[0] as TaglineKey | undefined;
  return first && (TAGLINE_KEYS as readonly string[]).includes(first) ? first : "home";
}

function internalUrl(event: MouseEvent, anchor: HTMLAnchorElement): URL | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download") || anchor.dataset.noTransition !== undefined) return null;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin) return null;
  // Same page (hash or query only): let the browser handle it.
  if (url.pathname === location.pathname) return null;
  return url;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function PageTransition() {
  const t = useTranslations("Intro");
  const router = useRouter();
  const pathname = usePathname();
  const [stage, setStage] = useState<Stage>(null);
  const [tagline, setTagline] = useState<TaglineKey>("home");
  const [arrive, setArrive] = useState(0);
  const run = useRef(0);
  const arrived = useRef<(() => void) | null>(null);
  const pendingHref = useRef<string | null>(null);

  const finish = useCallback(() => setStage(null), []);

  const skip = useCallback(() => {
    run.current++;
    if (pendingHref.current) router.push(pendingHref.current);
    pendingHref.current = null;
    setStage(null);
  }, [router]);

  useEffect(() => {
    const onClick = async (event: MouseEvent) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = internalUrl(event, anchor);
      if (!url) return;
      // Capture phase: next/link would otherwise handle the click first.
      event.preventDefault();
      event.stopPropagation();

      const id = ++run.current;
      const href = url.pathname + url.search + url.hash;
      pendingHref.current = href;
      setTagline(taglineKeyFor(url.pathname));
      router.prefetch(href);

      setStage("rise");
      const covered = wait(COVER_MS);
      await wait(PUSH_MS);
      if (id !== run.current) return;

      const routeChanged = new Promise<void>((resolve) => (arrived.current = resolve));
      pendingHref.current = null;
      router.push(href);
      await Promise.all([covered, Promise.race([routeChanged, wait(MAX_WAIT_MS)])]);
      if (id !== run.current) return;
      if (!url.hash) window.scrollTo({ top: 0, behavior: "instant" });
      setStage("fade");
      await wait(FADE_MS);
      if (id !== run.current) return;
      setStage("reveal");
      setArrive((n) => n + 1);
      document.documentElement.dataset.arrive = "";
      await wait(REVEAL_MS);
      if (id !== run.current) return;
      finish();
      setTimeout(() => delete document.documentElement.dataset.arrive, 200);
    };
    // Fetch a page as soon as the pointer comes over its link, so it is ready by the click.
    const fetched = new Set<string>();
    const onOver = (event: PointerEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || (anchor.target && anchor.target !== "_self")) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname || fetched.has(url.pathname)) return;
      fetched.add(url.pathname);
      router.prefetch(url.pathname + url.search);
    };
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("pointerover", onOver);
    };
  }, [router, finish]);

  // The new route rendered behind the curtain.
  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    if (!stage) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, skip]);

  return (
    <>
      <div data-stage={stage ?? undefined} aria-hidden={stage ? undefined : true} className="theme-dark intro-root fixed inset-0 z-[80] overflow-hidden">
        <div className="intro-dim absolute inset-0" />
        <div className="intro-glow absolute inset-x-0 -bottom-[10%] h-[130%] origin-bottom" />
        <div className="grain absolute inset-0" />
        <p
          role="status"
          className="intro-tagline absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center font-mono text-lg uppercase tracking-[0.12em] text-text-strong sm:text-3xl"
        >
          {stage ? t(`tagline.${tagline}`) : ""}
        </p>
        {stage && (
          <button type="button" onClick={skip} className="btn btn-ghost absolute bottom-6 right-6 !min-h-10 text-sm">
            {t("skip")}
          </button>
        )}
      </div>
      <div key={arrive} data-on={arrive ? "" : undefined} aria-hidden className="intro-arrive fixed inset-x-0 top-0 z-[45] h-56" />
    </>
  );
}
