import { Dawn } from "./dawn";
import { SectionHeading } from "./section-heading";

/** Dark top of an inner page with a blue glow from above, which dawns into the white page. */
export function PageTop({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header data-dark className="page-top theme-dark relative pt-36 sm:pt-44">
        <div aria-hidden className="grain absolute inset-0" />
        <div className="relative mx-auto max-w-[90rem] px-6">{children}</div>
      </header>
      <Dawn className="h-[55svh]" />
    </>
  );
}

/** Top of inner pages: big two-line heading and lead text. */
export function PageHero({ eyebrow, title, accent, lead, children }: { eyebrow: string; title: string; accent: string; lead?: string; children?: React.ReactNode }) {
  return (
    <PageTop>
      <SectionHeading as="h1" eyebrow={eyebrow} title={title} accent={accent} size="xl" />
      {lead && (
        <p data-reveal="up" style={{ ["--reveal-delay" as string]: "200ms" }} className="mt-8 max-w-2xl text-lg leading-relaxed text-muted">
          {lead}
        </p>
      )}
      {children}
    </PageTop>
  );
}
