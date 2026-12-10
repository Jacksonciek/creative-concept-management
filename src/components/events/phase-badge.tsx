import { getTranslations } from "next-intl/server";
import type { EventPhase } from "@/lib/supabase/database.types";

const STYLES: Record<EventPhase, string> = {
  upcoming: "bg-accent/15 text-accent",
  ongoing: "bg-accent-bright/15 text-accent-bright",
  past: "bg-white/10 text-muted",
};

export async function PhaseBadge({ phase }: { phase: EventPhase }) {
  const t = await getTranslations("Phase");
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${STYLES[phase]}`}>{t(phase)}</span>
  );
}
