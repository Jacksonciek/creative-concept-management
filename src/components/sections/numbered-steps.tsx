import { StepsSpy } from "@/components/motion/steps-spy";

type Step = { title: string; body: string };

/**
 * Numbered content (CLAUDE.md 6.12.7): used for the EO's process and the exhibitor
 * "how to book" steps. StepsSpy lights the row in the middle of the screen.
 */
export function NumberedSteps({ steps }: { steps: Step[] }) {
  return (
    <StepsSpy className="steps space-y-3">
      {steps.map((step, i) => (
        <li key={step.title} data-step className="step grid gap-2 rounded-2xl border border-border bg-surface p-6 sm:grid-cols-[4rem_14rem_1fr] sm:items-baseline sm:gap-6">
          <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
          <h3 className="text-lg font-semibold text-text-strong">{step.title}</h3>
          <p className="text-sm leading-relaxed text-muted">{step.body}</p>
        </li>
      ))}
    </StepsSpy>
  );
}
