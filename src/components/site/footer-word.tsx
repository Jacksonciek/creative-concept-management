"use client";

import { useEffect, useRef } from "react";

/**
 * The big "Creative Concept" in the footer (owner request of 2026-12-18, ref. jacksonciek.my.id):
 * faint letters whose edges light up like glass round the pointer, over a pool of blue light.
 * When the pointer is elsewhere, the light walks along the word by itself. Static light under
 * reduced motion. Decorative.
 */
export function FooterWord({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let visible = false;
    let pointer: { x: number; y: number } | null = null;
    let lastMove = 0;
    const at = { x: 0.3, y: 0.6 };
    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      // Follow the pointer; after two seconds without it, drift along the word on a slow loop.
      const idle = !pointer || now - lastMove > 2000;
      const goal = idle ? { x: 0.5 + 0.45 * Math.sin(now / 2400), y: 0.5 + 0.12 * Math.sin(now / 1300) } : pointer!;
      at.x += (goal.x - at.x) * (idle ? 0.04 : 0.16);
      at.y += (goal.y - at.y) * (idle ? 0.04 : 0.16);
      el.style.setProperty("--mx", `${(at.x * 100).toFixed(2)}%`);
      el.style.setProperty("--my", `${(at.y * 100).toFixed(2)}%`);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
      lastMove = performance.now();
    };
    const footer = el.closest("footer") ?? el;
    footer.addEventListener("pointermove", move as EventListener);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      kick();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", kick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      footer.removeEventListener("pointermove", move as EventListener);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  return (
    <p ref={ref} aria-hidden className="footer-word relative isolate mt-10 select-none text-center">
      <span className="footer-word-pool pointer-events-none absolute inset-x-0 bottom-0 h-[70%]" />
      {text}
      <span className="footer-word-glow absolute inset-0">{text}</span>
    </p>
  );
}
