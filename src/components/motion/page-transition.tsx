"use client";

import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { locales } from "@/i18n/routing";

/**
 * Page intro (CLAUDE.md 6.12.11, frames in intro_every_pages/):
 * 1. after an internal link click the page dims and a one-line tagline appears;
 * 2. a glow rises from the bottom until a full-screen curtain covers the page;
 * 3. the route changes behind the curtain;
 * 4. the curtain recedes upward, leaving a soft glow at the top of the new page.
 * Plays on every internal navigation. Skippable (click / Escape). Disabled under reduced
 * motion. Browser back/forward stay native (no interception).
 */

const TAGLINE_KEYS = ["events", "portfolio", "partners", "services", "about", "contact", "register", "privacy"] as const;
type TaglineKey = (typeof TAGLINE_KEYS)[number] | "home";

const COVER_MS = 650;
const REVEAL_MS = 700;

function taglineKeyFor(pathname: string): TaglineKey {
  const parts = pathname.split("/").filter(Boolean);
  if ((locales as readonly string[]).includes(parts[0] ?? "")) parts.shift();
  const first = parts[0] as TaglineKey | undefined;
  return first && (TAGLINE_KEYS as readonly string[]).includes(first) ? first : "home";
}

function isInternalNavigation(event: MouseEvent, anchor: HTMLAnchorElement): URL | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download") || anchor.dataset.noTransition !== undefined) return null;
  const url = new URL(anchor.href, location.href);
  if (url.origin !== location.origin || url.pathname.startsWith("/admin")) return null;
  // Same page (hash or query only): let the browser handle it.
  if (url.pathname === location.pathname) return null;
  return url;
}

export function PageTransition() {
  const t = useTranslations("Intro");
  const router = useRouter();
  const pathname = usePathname();
  const overlay = useRef<HTMLDivElement>(null);
  const [tagline, setTagline] = useState<TaglineKey | null>(null);
  const pendingPath = useRef<string | null>(null);
  const running = useRef<Animation[]>([]);

  const stopAll = useCallback(() => {
    running.current.forEach((a) => a.cancel());
    running.current = [];
  }, []);

  const reveal = useCallback(() => {
    const el = overlay.current;
    if (!el) return;
    stopAll();
    const anim = el.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(-100%)", opacity: 1 },
      ],
      { duration: REVEAL_MS, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" },
    );
    running.current = [anim];
    anim.onfinish = () => {
      el.dataset.state = "idle";
      setTagline(null);
      anim.cancel();
    };
  }, [stopAll]);

  const skip = useCallback(() => {
    if (pendingPath.current) {
      router.push(pendingPath.current);
      pendingPath.current = null;
    }
    stopAll();
    if (overlay.current) overlay.current.dataset.state = "idle";
    setTagline(null);
  }, [router, stopAll]);

  // Intercept internal link clicks.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = isInternalNavigation(event, anchor);
      const el = overlay.current;
      if (!url || !el) return;

      event.preventDefault();
      event.stopPropagation();
      const href = url.pathname + url.search + url.hash;
      pendingPath.current = href;
      setTagline(taglineKeyFor(url.pathname));
      el.dataset.state = "covering";
      stopAll();
      const cover = el.animate(
        [
          { transform: "translateY(100%)", opacity: 0.6 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: COVER_MS, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" },
      );
      running.current = [cover];
      cover.onfinish = () => {
        if (pendingPath.current !== href) return;
        el.dataset.state = "covered";
        router.push(href);
      };
    };
    // Capture phase: next/link handles the click (and calls preventDefault) before a bubbling
    // document listener would run. We take over the navigation instead.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [router, stopAll]);

  // The route changed behind the curtain: reveal the new page.
  useEffect(() => {
    if (pendingPath.current === null) return;
    pendingPath.current = null;
    reveal();
  }, [pathname, reveal]);

  useEffect(() => {
    if (!tagline) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tagline, skip]);

  return (
    <div
      ref={overlay}
      data-page-transition
      data-state="idle"
      aria-hidden={tagline ? undefined : true}
      className="page-transition fixed inset-0 z-[80] flex items-center justify-center"
    >
      {tagline && (
        <>
          <p className="px-6 text-center font-mono text-xl uppercase tracking-wide text-text-strong sm:text-3xl" role="status">
            {t(`tagline.${tagline}`)}
          </p>
          <button
            type="button"
            onClick={skip}
            className="absolute bottom-8 right-8 rounded-lg border border-white/30 px-4 py-2 text-sm text-text-strong"
          >
            {t("skip")}
          </button>
        </>
      )}
    </div>
  );
}
