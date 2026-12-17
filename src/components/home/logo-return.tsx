"use client";

import { useEffect, useRef } from "react";
import { clamp01, follow } from "@/components/motion/scroll-scene";
import mark from "../../../public/brand/ccm-mark-navy-lg.png";

/**
 * The (CC) mark that leaves the navbar for the middle of the "Why brands come back" scene and,
 * once the reasons have gone, flies back to the navbar (owner points 7 and 15, frames
 * brands-come-back/, ref. weflash.studio). While it is away the navbar's own mark is hidden and the
 * navbar stays on screen. Without motion it simply stands in the middle.
 */
export function LogoReturn() {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current!;
    const root = document.documentElement;
    if (root.dataset.motion !== "on") return;
    const scene = img.closest<HTMLElement>(".scene")!;
    const stop = follow(
      scene,
      () => {
        const r = scene.getBoundingClientRect();
        root.toggleAttribute("data-nav-pin", r.top < innerHeight * 0.5 && r.bottom > innerHeight);
        return -r.top / Math.max(1, r.height - innerHeight);
      },
      (p) => {
        // Out of the navbar, and back into it once the reasons have left.
        const t = clamp01((p - 0.04) / 0.2) - clamp01((p - 0.8) / 0.17);
        const f = t * t * (3 - 2 * t);
        const nav = document.querySelector(".nav-logo img")?.getBoundingClientRect();
        const away = p > 0 && p < 1;
        root.toggleAttribute("data-logo-away", away);
        img.style.opacity = p > 0 ? "1" : "0";
        if (!nav || !img.offsetWidth) return;
        // The image rests centred in the stage; measured without its transform.
        const stage = img.parentElement!.getBoundingClientRect();
        const dx = nav.left + nav.width / 2 - (stage.left + stage.width / 2);
        const dy = nav.top + nav.height / 2 - (stage.top + stage.height / 2);
        const s = nav.width / img.offsetWidth;
        img.style.transform = `translate(${dx * (1 - f)}px, ${dy * (1 - f)}px) perspective(900px) rotateY(${Math.sin(f * Math.PI) * 42}deg) scale(${s + (1 - s) * f})`;
      },
    );
    return () => {
      stop();
      root.removeAttribute("data-nav-pin");
      root.removeAttribute("data-logo-away");
    };
  }, []);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={mark.src} alt="" width={561} height={431} className="absolute left-1/2 top-1/2 z-10 h-auto w-[min(34vw,10rem)] -translate-x-1/2 -translate-y-1/2 lg:w-[min(22vw,15rem)]" />
  );
}
