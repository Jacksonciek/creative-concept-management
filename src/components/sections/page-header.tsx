import { Container } from "./section-heading";

export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="pb-10 pt-16" style={{ backgroundImage: "var(--gradient-section-alt)" }}>
      <Container>
        <h1 className="text-4xl font-semibold tracking-tight text-text-strong text-balance sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg text-muted">{intro}</p>}
      </Container>
    </header>
  );
}
