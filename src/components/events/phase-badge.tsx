import { getTranslations } from "next-intl/server";
import type { EventPhase } from "@/lib/events/phase";

export async function PhaseBadge({ phase }: { phase: EventPhase }) {
  const t = await getTranslations("Phase");
  const live = phase !== "past";
  return (
    <span className={`glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${live ? "text-accent" : "text-text"}`}>
      {live && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-accent-bright motion-reduce:animate-none" />}
      {t(phase)}
    </span>
  );
}
