"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { SPLASH_SESSION_KEY as SESSION_KEY } from "./boot";

const MIN_MS = 1500; // duration target 1.5-3 s (CLAUDE.md 6.1)
const MAX_MS = 3000;

/** Real preloader: waits for fonts and hero assets (`[data-hero-asset]`), capped at MAX_MS. */
export function Splash() {
  const t = useTranslations("Splash");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.splash !== "on") return;
    const started = performance.now();
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      sessionStorage.setItem(SESSION_KEY, "1");
      const el = ref.current;
      const anim = el?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: "ease-out", fill: "forwards" });
      const cleanup = () => delete root.dataset.splash;
      if (anim) anim.onfinish = cleanup;
      else cleanup();
    };

    const assets = Array.from(document.querySelectorAll<HTMLImageElement | HTMLVideoElement>("[data-hero-asset]")).map(
      (el) =>
        new Promise<void>((resolve) => {
          if (el instanceof HTMLImageElement ? el.complete : el.readyState >= 2) return resolve();
          el.addEventListener("load", () => resolve(), { once: true });
          el.addEventListener("loadeddata", () => resolve(), { once: true });
          el.addEventListener("error", () => resolve(), { once: true });
        }),
    );
    const ready = Promise.all([document.fonts?.ready, ...assets]).then(() => {
      const wait = Math.max(0, MIN_MS - (performance.now() - started));
      setTimeout(finish, wait);
    });
    const cap = setTimeout(finish, MAX_MS);
    void ready;
    return () => clearTimeout(cap);
  }, []);

  return (
    <div
      ref={ref}
      data-splash-overlay
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[90] hidden flex-col items-center justify-center gap-6 bg-canvas"
      style={{ backgroundImage: "var(--gradient-section)" }}
    >
      <p className="text-lg font-semibold tracking-tight text-text-strong sm:text-2xl">Creative Concept Management</p>
      <div aria-hidden className="h-px w-40 overflow-hidden bg-border">
        <div className="splash-bar h-full w-full" style={{ backgroundImage: "var(--gradient-line)" }} />
      </div>
      <span className="sr-only">{t("loading")}</span>
      <button
        type="button"
        onClick={() => {
          sessionStorage.setItem(SESSION_KEY, "1");
          delete document.documentElement.dataset.splash;
        }}
        className="absolute bottom-8 right-8 rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-text"
      >
        {t("skip")}
      </button>
    </div>
  );
}
