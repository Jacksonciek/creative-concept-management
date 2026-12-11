/**
 * Section heading in the house style (ref. ad.boutique): a bold sans line followed by an italic
 * serif accent line. Lines slide up from behind a mask when the heading enters the viewport.
 */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  as: Tag = "h2",
  id,
  className,
  size = "lg",
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  size?: "lg" | "xl";
}) {
  const sizes = size === "xl" ? "text-5xl sm:text-7xl lg:text-8xl" : "text-4xl sm:text-5xl lg:text-6xl";
  return (
    <div className={className}>
      {eyebrow && (
        <p data-reveal="up" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-accent">
          <span aria-hidden className="size-1.5 rounded-full bg-accent shadow-[0_0_12px_var(--color-accent)]" />
          {eyebrow}
        </p>
      )}
      <Tag id={id} data-reveal="lines" className={`display text-text-strong ${sizes}`}>
        <span className="line-mask">
          <span>{title}</span>
        </span>
        {accent && (
          <span className="line-mask">
            <span className="accent-serif text-gradient" style={{ ["--reveal-delay" as string]: "90ms" }}>
              {accent}
            </span>
          </span>
        )}
      </Tag>
    </div>
  );
}
