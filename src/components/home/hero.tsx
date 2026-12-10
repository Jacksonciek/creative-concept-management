import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import type { PublicEvent } from "@/lib/data/public";
import { localize } from "@/lib/i18n-text";
import { EventDates } from "@/components/events/event-dates";
import { HeroCanvas } from "@/components/motion/hero-canvas";

/**
 * Hero (CLAUDE.md 6.2). Server-rendered title, dates, city and CTAs. The gradient is the
 * Phase 1 fallback visual (6.12.2); the 3D scene is a Phase 2 progressive enhancement.
 */
export async function Hero({ event }: { event: PublicEvent | null }) {
  const [t, locale] = await Promise.all([getTranslations("Hero"), getLocale() as Promise<AppLocale>]);

  return (
    <section aria-labelledby="hero-title" className="relative -mt-[4.5rem] overflow-hidden">
      <div aria-hidden className="hero-gradient absolute inset-0" />
      <HeroCanvas />
      <div className="relative mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-end px-6 pb-16 pt-40 sm:pb-24">
        {event ? (
          <>
            <p className="text-sm font-medium uppercase tracking-widest text-accent">
              {event.phase === "ongoing" ? t("eyebrowOngoing") : t("eyebrowUpcoming")}
            </p>
            <h1 id="hero-title" className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-text-strong text-balance sm:text-6xl">
              {localize(event.title_i18n, locale)}
            </h1>
            <p className="mt-4 text-lg text-text">
              <EventDates start={event.start_date} end={event.end_date} />
              {event.city && <> · {localize(event.city.name_i18n, locale)}</>}
              {event.venue_name && <> · {event.venue_name}</>}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {event.registration_open ? (
                <>
                  <Link href={`/register/visitor?event=${event.slug}`} className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
                    {t("register")}
                  </Link>
                  <Link href={`/register/exhibitor?event=${event.slug}`} className="glass rounded-xl px-6 py-3 font-semibold text-text-strong">
                    {t("rentBooth")}
                  </Link>
                </>
              ) : (
                <Link href={`/events/${event.slug}`} className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
                  {t("details")}
                </Link>
              )}
              <Link href="/register/client" className="rounded-xl border border-border px-6 py-3 font-semibold text-text-strong hover:bg-white/5">
                {t("consult")}
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 id="hero-title" className="max-w-4xl text-4xl font-semibold tracking-tight text-text-strong text-balance sm:text-6xl">
              {t("fallbackTitle")}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-text">{t("fallbackBody")}</p>
            <div className="mt-8">
              <Link href="/register/client" className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
                {t("consult")}
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
