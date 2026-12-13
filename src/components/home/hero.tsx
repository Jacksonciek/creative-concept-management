import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { events } from "@/content/events";
import { getFloorPlan } from "@/content/booths";
import { formatEventDates } from "@/lib/events/format";
import { HeroCanvas } from "@/components/motion/hero-canvas";
import { Countdown } from "@/components/motion/countdown";
import { FloorPlanSvg } from "@/components/events/floor-plan-svg";

/**
 * Landing hero (owner points 9 and 12): the upcoming Centre Point Education Expo 2027 over a
 * flowing blue gradient (ref. propagande.studio). The tilted atrium plan on the right is the
 * slot the 3D atrium tour will take later; until then it is a static SVG preview.
 */
export async function Hero() {
  const event = events.find((e) => e.featured)!;
  const [t, booking, common, locale] = await Promise.all([
    getTranslations("Hero"),
    getTranslations("Event.booking"),
    getTranslations("Common"),
    getLocale(),
  ]);
  const plan = getFloorPlan(event.slug);
  const dates = formatEventDates(event, locale, "long") ?? common("datesTbc");
  const [name, edition] = [event.title.replace(/\s\d{4}$/, ""), String(event.year)];
  const href = `/events/${event.slug}`;

  return (
    <section aria-labelledby="hero-title" className="hero-field relative isolate flex min-h-[100svh] items-end overflow-hidden">
      <HeroCanvas />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-canvas" />

      <div className="relative mx-auto grid w-full max-w-[90rem] gap-12 px-6 pb-16 pt-32 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:pb-24">
        <div>
          <p data-reveal="up" className="glass inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full px-4 py-2 text-xs font-semibold text-text-strong">
            <span className="flex items-center gap-1.5 text-accent">
              <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-accent-bright motion-reduce:animate-none" />
              {t("eyebrow")}
            </span>
            <span aria-hidden className="text-muted">·</span>
            <span>{event.venue}</span>
            <span aria-hidden className="text-muted">·</span>
            <span className="text-muted">{dates}</span>
          </p>

          <h2 id="hero-title" data-reveal="lines" className="display mt-7 text-[clamp(3rem,9vw,7.5rem)] text-text-strong">
            {name.split(" ").reduce<string[][]>((lines, word, i) => {
              // Two lines: "Centre Point" / "Education Expo".
              (lines[i < 2 ? 0 : 1] ??= []).push(word);
              return lines;
            }, []).map((words, i) => (
              <span key={i} className="line-mask">
                <span style={{ ["--reveal-delay" as string]: `${i * 90}ms` }}>{words.join(" ")}</span>
              </span>
            ))}
            <span className="line-mask">
              <span className="accent-serif text-gradient pr-2" style={{ ["--reveal-delay" as string]: "200ms" }}>
                {edition}
              </span>
            </span>
          </h2>

          <p data-reveal="up" style={{ ["--reveal-delay" as string]: "250ms" }} className="mt-6 max-w-xl text-base leading-relaxed text-text sm:text-lg">
            {t("lead")}
          </p>

          <div data-reveal="up" style={{ ["--reveal-delay" as string]: "330ms" }} className="mt-8 flex flex-wrap items-center gap-3">
            <Link href={`${href}#booking`} className="btn btn-primary">
              {t("ctaBooth")}
              <span aria-hidden>→</span>
            </Link>
            <Link href={href} className="btn btn-ghost glass">
              {t("ctaPlan")}
            </Link>
          </div>
          {event.startDate && (
            <div data-reveal="up" style={{ ["--reveal-delay" as string]: "400ms" }} className="mt-8">
              <Countdown startDate={event.startDate} />
            </div>
          )}
        </div>

        {plan && (
          <Link
            href={`${href}#booking`}
            data-reveal="blur"
            style={{ ["--reveal-delay" as string]: "300ms" }}
            className="group glass hidden rounded-[2rem] p-4 lg:block"
            aria-label={t("ctaPlan")}
          >
            <div className="[perspective:1200px]">
              <FloorPlanSvg
                plan={plan}
                title={booking("planLabel", { event: event.title })}
                labels={{ stage: booking("stage"), entrance: booking("entrance"), escalator: booking("escalator") }}
                className="h-auto w-full transition-transform duration-700 ease-out [transform:rotateX(38deg)_rotateZ(-8deg)] group-hover:[transform:rotateX(26deg)_rotateZ(-4deg)] motion-reduce:transition-none"
              />
            </div>
            <p className="mt-2 flex items-center justify-between px-2 text-sm">
              <span className="font-semibold text-text-strong">{t("tour")}</span>
              <span aria-hidden className="text-accent">↗</span>
            </p>
          </Link>
        )}
      </div>

      <span aria-hidden className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-[0.65rem] uppercase tracking-[0.3em] text-muted sm:block">
        {t("scroll")}
      </span>
    </section>
  );
}
