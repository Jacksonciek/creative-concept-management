import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ScrollGrow } from "@/components/motion/scroll-grow";

/**
 * Closing CTA (frames ccm-background-line/036-040): a blue block that grows from a card to
 * nearly the full screen as it scrolls in, then shows the call to action.
 */
export async function Finale() {
  const t = await getTranslations("Finale");
  return (
    <section aria-labelledby="finale-title" className="relative h-[180vh]">
      <div className="sticky top-0 flex h-svh items-center justify-center overflow-hidden px-3">
        <ScrollGrow className="theme-blue band-blue finale-block flex h-[86svh] w-full flex-col items-center justify-center rounded-[2.5rem] px-6 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-text/80">{t("eyebrow")}</p>
          <h2 id="finale-title" className="display mt-5 max-w-4xl text-5xl text-text-strong sm:text-7xl">
            {t("title")} <em className="font-serif">{t("accent")}</em>
          </h2>
          <Link href="/contact" className="btn mt-10 bg-white !text-[#003bb3] hover:-translate-y-0.5">
            {t("cta")} <span aria-hidden>→</span>
          </Link>
        </ScrollGrow>
      </div>
    </section>
  );
}
