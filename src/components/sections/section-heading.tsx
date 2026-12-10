export function SectionHeading({
  eyebrow,
  title,
  id,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  id?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div data-reveal="up" className="max-w-2xl">
      {eyebrow && <p className="text-sm font-medium uppercase tracking-widest text-accent">{eyebrow}</p>}
      <Tag id={id} className="mt-3 text-3xl font-semibold tracking-tight text-text-strong text-balance sm:text-4xl">
        {title}
      </Tag>
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-6xl px-6 ${className}`}>{children}</div>;
}
