import { LineField } from "@/components/motion/line-field";

/**
 * Passage from a dark band to the white page (owner point 8, frames background/, ref.
 * tibdigital.com): the dark base, a curved blue glow that rises from below, then white.
 */
export function Dawn({ className = "h-[95svh]", lines = false }: { className?: string; lines?: boolean }) {
  return (
    <div aria-hidden className={`dawn theme-dark relative ${className}`}>
      <div data-dark className="absolute inset-x-0 top-0 h-3/5" />
      {lines && <LineField tone="dark" />}
      <div className="grain absolute inset-0" />
    </div>
  );
}
