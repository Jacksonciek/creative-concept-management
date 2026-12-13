import { SectionHeading } from "./section-heading";

/** Top of inner pages: glow, big two-line heading, lead text. */
export function PageHero({ eyebrow, title, accent, lead, children }: { eyebrow: string; title: string; accent: string; lead?: string; children?: React.ReactNode }) {
  return (
    <header className="relative overflow-hidden pb-16 pt-36 sm:pt-44">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] bg-[radial-gradient(60%_60%_at_50%_0%,rgb(0_92_255/0.35),transparent_70%)]" />
      <div aria-hidden className="grain absolute inset-0" />
      <div className="relative mx-auto max-w-[90rem] px-6">
        <SectionHeading as="h1" eyebrow={eyebrow} title={title} accent={accent} size="xl" />
        {lead && (
          <p data-reveal="up" style={{ ["--reveal-delay" as string]: "200ms" }} className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">
            {lead}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}
