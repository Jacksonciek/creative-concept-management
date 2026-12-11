"use client";

import { useEffect, useRef } from "react";

/**
 * Statement that lights up word by word as it scrolls through the viewport (owner point 6,
 * ref. ad.boutique: a large paragraph starts dim and each word brightens in reading order).
 * Sets `--p` (0..1) per word; CSS maps it to opacity. Without JS or with reduced motion every
 * word is fully visible. Chinese has no spaces, so it is split per character.
 */
export function ScrollWords({ text, className, lang }: { text: string; className?: string; lang?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const units = lang?.startsWith("zh") ? Array.from(text) : text.split(/(\s+)/).filter((w) => w.trim());

  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.dataset.motion !== "on") return;
    const words = [...el.querySelectorAll<HTMLElement>(".scroll-word")];
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the top of the block is at 85% of the viewport, 1 when its bottom reaches 40%.
      const start = vh * 0.85;
      const end = vh * 0.4;
      const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end + rect.height)));
      const lit = progress * words.length;
      words.forEach((w, i) => w.style.setProperty("--p", String(Math.min(1, Math.max(0, lit - i)))));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [text]);

  return (
    <p ref={ref} className={className} aria-label={text}>
      {units.map((w, i) => (
        <span key={i} aria-hidden className="scroll-word" style={{ ["--p" as string]: 1 }}>
          {w}
          {lang?.startsWith("zh") ? "" : " "}
        </span>
      ))}
    </p>
  );
}
