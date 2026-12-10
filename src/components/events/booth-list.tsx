import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { Database } from "@/lib/supabase/database.types";

type Booth = Database["public"]["Views"]["booths_public"]["Row"];

const STATUS_STYLE = {
  available: "border-accent/50 text-accent",
  reserved: "border-white/20 text-muted",
  sold: "border-white/10 text-muted",
} as const;

/**
 * Booth list: the 2D stepping stone before the 3D booth explorer (CLAUDE.md 6.4).
 * Reads the same booths data the 3D explorer will use.
 */
export async function BoothList({
  booths,
  eventSlug,
  registrationOpen,
}: {
  booths: Booth[];
  eventSlug: string;
  registrationOpen: boolean;
}) {
  const t = await getTranslations("Events");
  return (
    <section aria-labelledby="booths-title">
      <h2 id="booths-title" className="text-2xl font-semibold text-text-strong">
        {t("exhibitors")}
      </h2>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {booths.map((b) => (
          <li key={b.id} className={`rounded-xl border p-4 ${STATUS_STYLE[b.status]}`}>
            <p className="font-mono text-sm">{b.code}</p>
            <p className="mt-1 text-xs">
              {t(`booths.${b.status}`)}
              {b.area_sqm ? ` · ${b.area_sqm} m²` : ""}
            </p>
            {b.status === "sold" && b.brand_name && <p className="mt-2 font-semibold text-text-strong">{b.brand_name}</p>}
            {b.status === "available" && registrationOpen && (
              <Link
                href={`/register/exhibitor?event=${eventSlug}&booth=${encodeURIComponent(b.code)}`}
                className="mt-3 inline-block text-sm font-semibold text-accent hover:underline"
              >
                {t("booths.bookThis")}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
