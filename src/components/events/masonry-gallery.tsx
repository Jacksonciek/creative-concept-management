import { getTranslations } from "next-intl/server";
import type { EventMedia } from "@/lib/media";
import { SectionHeading } from "@/components/ui/section-heading";

// Varied tile shapes so the placeholder already reads as a Pinterest-style wall.
const PLACEHOLDER_RATIOS = ["3/4", "4/3", "1/1", "3/5", "4/5", "16/10", "2/3", "5/4", "3/4", "1/1", "4/5", "16/9"];

/**
 * Photo and video wall for one event (owner point 10): a masonry layout (CSS columns) placed
 * after the event description. Files come from Supabase Storage `event-media/<slug>/`. Until
 * photos are uploaded it shows rounded placeholder tiles (owner point 7).
 */
export async function MasonryGallery({ media, title }: { media: EventMedia[]; title: string }) {
  const t = await getTranslations("Event.gallery");
  const empty = media.length === 0;

  return (
    <section aria-labelledby="gallery-title" className="mx-auto max-w-[90rem] px-6 py-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading id="gallery-title" title={t("title")} accent={t("accent")} />
        <p data-reveal="up" className="max-w-sm text-sm text-muted">
          {empty ? t("placeholder") : t("count", { count: media.length })}
        </p>
      </div>

      <ul className="mt-12 columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {empty
          ? PLACEHOLDER_RATIOS.map((ratio, i) => (
              <li key={i} data-reveal="photo" className="mb-3 break-inside-avoid sm:mb-4" style={{ ["--reveal-delay" as string]: `${(i % 4) * 70}ms` }}>
                <div aria-hidden className="reveal-photo-img placeholder-tile rounded-[1.25rem]" style={{ aspectRatio: ratio }} />
              </li>
            ))
          : media.map((m, i) => (
              <li key={m.name} data-reveal="photo" className="mb-3 break-inside-avoid overflow-hidden rounded-[1.25rem] sm:mb-4" style={{ ["--reveal-delay" as string]: `${(i % 4) * 70}ms` }}>
                {m.kind === "video" ? (
                  <video src={m.url} controls preload="none" playsInline className="reveal-photo-img block w-full bg-surface-2" aria-label={`${t("video")} · ${title}`} />
                ) : (
                  // Unknown dimensions in a masonry column: a plain lazy <img> keeps each
                  // photo's own aspect ratio. Files are uploaded already sized and watermarked.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={`${title} · ${i + 1}`} loading="lazy" decoding="async" className="reveal-photo-img block h-auto w-full" />
                )}
              </li>
            ))}
      </ul>
    </section>
  );
}
