"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { LanguageSwitcher } from "./language-switcher";
import { schedule, unschedule } from "@/components/motion/frame";

const FEATURED_HREF = "/events/centre-point-education-expo-2027";

/**
 * Navbar (owner point 4, ref. awmedia.marketing): a floating liquid-glass pill with the logo on
 * the left, links in the middle (Events opens a small menu), and a bright pill CTA plus a round
 * menu button on the right. It slides away while scrolling down and returns on scroll up.
 * On small screens the links move into a glass panel that drops from the pill.
 */
export function SiteHeader({ logo }: { logo: React.ReactNode }) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const menuId = useId();
  const eventsId = useId();
  const eventsRef = useRef<HTMLDivElement>(null);

  // Close menus on navigation (adjusting state during render, not in an effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setEventsOpen(false);
  }

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      // Home: stay in place until a while after the brand logo has docked (brand-intro.tsx).
      const hold = Number(document.documentElement.dataset.navHold ?? 0);
      setHidden(y > last && y > Math.max(140, window.innerHeight, hold));
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Dark glass with light text while a dark band ([data-dark]) is behind the navbar.
  useEffect(() => {
    const root = document.documentElement;
    let queued = false;
    let dark = false;
    // Read in the shared frame's read phase, so it never forces an extra layout (frame.ts).
    const job = {
      read: () => {
        dark = [...document.querySelectorAll("[data-dark]")].some((el) => {
          const r = el.getBoundingClientRect();
          return r.top < 44 && r.bottom > 44;
        });
      },
      write: () => {
        queued = false;
        if (root.hasAttribute("data-nav-dark") !== dark) root.toggleAttribute("data-nav-dark", dark);
      },
    };
    const kick = () => {
      if (queued) return;
      queued = true;
      schedule(job);
    };
    kick();
    const ro = new ResizeObserver(kick);
    ro.observe(document.body);
    addEventListener("scroll", kick, { passive: true });
    return () => {
      unschedule(job);
      ro.disconnect();
      removeEventListener("scroll", kick);
    };
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen && !eventsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setEventsOpen(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (eventsRef.current && !eventsRef.current.contains(e.target as Node)) setEventsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [menuOpen, eventsOpen]);

  const links = [
    { href: "/booths", label: t("booths") },
    { href: "/partners", label: t("partners") },
    { href: "/services", label: t("services") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ] as const;
  const eventLinks = [
    { href: FEATURED_HREF, label: t("upcomingLabel"), note: "Centre Point Education Expo 2027" },
    { href: "/events?kind=expo", label: t("flagship") },
    { href: "/events?kind=managed", label: t("privateLink") },
    { href: "/events", label: t("allEvents") },
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const linkClass = (active: boolean) =>
    `rounded-full px-3 py-2 text-sm xl:px-3.5 font-medium transition-colors ${
      active ? "bg-ink/[0.07] text-text-strong" : "text-text/80 hover:bg-ink/[0.05] hover:text-text-strong"
    }`;

  return (
    <header
      className="site-nav fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-5"
      data-hidden={hidden && !menuOpen && !eventsOpen ? "" : undefined}
    >
      <div className="relative mx-auto max-w-6xl">
        <nav
          aria-label={t("primary")}
          className="glass glass-lens flex h-14 items-center gap-2 rounded-full pl-3 pr-2 sm:h-[60px] sm:pl-4"
        >
          <Link href="/" className="nav-logo flex shrink-0 items-center gap-2.5 rounded-full py-1 pr-2" aria-label={t("home")}>
            {logo}
          </Link>

          <div className="mx-auto hidden items-center gap-0.5 lg:flex xl:gap-1">
            <div ref={eventsRef} className="relative">
              <button
                type="button"
                aria-expanded={eventsOpen}
                aria-controls={eventsId}
                onClick={() => setEventsOpen((o) => !o)}
                className={`${linkClass(isActive("/events"))} inline-flex items-center gap-1`}
              >
                {t("events")}
                <svg viewBox="0 0 12 12" aria-hidden className={`size-3 transition-transform ${eventsOpen ? "rotate-180" : ""}`}>
                  <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              <div
                id={eventsId}
                data-open={eventsOpen ? "" : undefined}
                className="nav-menu glass absolute left-1/2 top-[calc(100%+14px)] w-72 -translate-x-1/2 rounded-3xl p-2"
              >
                <ul>
                  {eventLinks.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="block rounded-2xl px-4 py-3 hover:bg-ink/[0.05]">
                        <span className="block text-sm font-semibold text-text-strong">{l.label}</span>
                        {l.note && <span className="mt-0.5 block text-xs text-accent">{l.note}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={linkClass(isActive(l.href))} aria-current={isActive(l.href) ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <Link href={`${FEATURED_HREF}#booking`} className="btn btn-primary !min-h-10 !px-4 !py-2 text-sm">
              {t("cta")}
            </Link>
            <button
              type="button"
              className="flex size-10 items-center justify-center rounded-full bg-ink/[0.05] text-text-strong lg:hidden"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <svg viewBox="0 0 20 20" aria-hidden className="size-5">
                {menuOpen ? (
                  <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                ) : (
                  <path d="M4 8h12M4 12h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </div>
        </nav>

        {/* Mobile panel: large links, separators, small secondary links, full-width CTA. */}
        <div
          id={menuId}
          data-open={menuOpen ? "" : undefined}
          className="nav-menu glass absolute inset-x-0 top-[calc(100%+10px)] max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-[1.75rem] p-5 lg:hidden"
        >
          <ul className="divide-y divide-border">
            {[{ href: "/", label: t("home") }, { href: "/events", label: t("events") }, ...links].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex items-center justify-between py-3 text-xl font-semibold sm:text-2xl text-text-strong">
                  {l.label}
                  <span aria-hidden className="text-muted">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-sm text-muted">
            {eventLinks.slice(1, 3).map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-text-strong">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center justify-between gap-3">
            <LanguageSwitcher placement="up" />
            <Link href="/contact" className="text-sm font-semibold text-accent">
              {t("collab")} →
            </Link>
          </div>
          <Link href={`${FEATURED_HREF}#booking`} className="btn btn-primary mt-5 w-full">
            {t("cta")}
          </Link>
        </div>
      </div>
    </header>
  );
}
