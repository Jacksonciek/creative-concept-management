import Image from "next/image";
import type { CcmEvent } from "@/content/events";
import { getEventMedia } from "@/lib/media";

/**
 * First uploaded photo of an event, or a rounded placeholder until photos exist (owner point 4).
 * `plain` leaves the year off the placeholder.
 */
export async function Cover({ event, sizes, plain = false }: { event: CcmEvent; sizes: string; plain?: boolean }) {
  const photo = (await getEventMedia(event.slug)).find((m) => m.kind === "image");
  if (photo) return <Image src={photo.url} alt={event.title} fill sizes={sizes} className="object-cover" />;
  return (
    <div aria-hidden className="placeholder-tile absolute inset-0 overflow-hidden rounded-[inherit]">
      {!plain && <span className="display absolute -bottom-[0.12em] right-[0.08em] text-[clamp(4rem,9vw,9rem)] text-accent/10">{String(event.year).slice(2)}</span>}
    </div>
  );
}
