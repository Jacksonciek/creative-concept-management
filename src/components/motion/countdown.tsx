"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/** Countdown to an event's opening (09:00 Jakarta). Renders nothing until mounted. */
export function Countdown({ startDate }: { startDate: string }) {
  const t = useTranslations("Hero.countdown");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (now === null) return null;
  const target = new Date(`${startDate}T09:00:00+07:00`).getTime();
  const diff = Math.max(0, target - now);
  if (diff === 0) return null;
  const parts = [
    { value: Math.floor(diff / 86_400_000), label: t("days") },
    { value: Math.floor((diff / 3_600_000) % 24), label: t("hours") },
    { value: Math.floor((diff / 60_000) % 60), label: t("minutes") },
  ];

  return (
    <div className="glass inline-flex items-center gap-5 rounded-2xl px-5 py-3">
      <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{t("label")}</span>
      <dl className="flex gap-4">
        {parts.map((p) => (
          <div key={p.label} className="flex items-baseline gap-1">
            <dt className="sr-only">{p.label}</dt>
            <dd className="text-2xl font-bold tabular-nums text-text-strong">{String(p.value).padStart(2, "0")}</dd>
            <span aria-hidden className="text-xs text-muted">
              {p.label}
            </span>
          </div>
        ))}
      </dl>
    </div>
  );
}
