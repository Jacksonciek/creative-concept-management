"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { Booth, FloorPlan } from "@/content/booths";
import type { AppLocale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { publicEnv } from "@/lib/env";
import { boothSchema, type BoothInput } from "@/lib/registration/schema";
import { submitBoothRegistration } from "@/app/[locale]/events/[slug]/actions";
import { Turnstile } from "@/components/register/turnstile";
import { Fireworks } from "@/components/motion/fireworks";
import { FloorPlanSvg, STATUS_FILL } from "./floor-plan-svg";

const REDIRECT_MS = 1800;

/**
 * Booth planner (owner points 9 and 11): visitors see who is where; exhibitors click an
 * available booth and register. The registration is emailed to the EO, then the browser opens
 * a plain WhatsApp chat. The 3D atrium will later replace the 2D plan with the same codes.
 */
export function BoothPlanner({ plan, eventSlug, eventTitle, whatsappUrl }: { plan: FloorPlan; eventSlug: string; eventTitle: string; whatsappUrl: string }) {
  const t = useTranslations("Event.booking");
  const f = useTranslations("Form");
  const common = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [selected, setSelected] = useState<Booth | null>(null);
  const [pending, startTransition] = useTransition();
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const { register, handleSubmit, formState, setError, setValue } = useForm<BoothInput>({
    resolver: zodResolver(boothSchema, undefined, { raw: true }),
    defaultValues: { boothCode: "", consent: false as unknown as true },
  });

  useEffect(() => {
    setValue("boothCode", selected?.status === "available" ? selected.code : "");
  }, [selected, setValue]);

  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => location.assign(whatsappUrl), REDIRECT_MS);
    return () => clearTimeout(id);
  }, [done, whatsappUrl]);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    if (!token) {
      setFormError(f("errors.captcha"));
      return;
    }
    const honeypot = (document.getElementById(`${formId}-website`) as HTMLInputElement | null)?.value ?? "";
    startTransition(async () => {
      const result = await submitBoothRegistration({ eventSlug, locale, turnstileToken: token, website: honeypot }, values);
      // Turnstile tokens are single-use: always get a fresh one.
      setToken("");
      setResetKey((k) => k + 1);
      if (result.ok) {
        setDone(true);
        return;
      }
      if (result.fieldErrors) {
        for (const [name, key] of Object.entries(result.fieldErrors)) setError(name as keyof BoothInput, { message: key });
      }
      setFormError(result.error === "invalid" ? null : f(`errors.${result.error}`));
    });
  });

  const statusLabel = (b: Booth) => t(b.status);
  const counts = { available: 0, reserved: 0, sold: 0 };
  plan.booths.forEach((b) => counts[b.status]++);

  const input = "w-full rounded-2xl border border-border bg-canvas/60 px-4 py-3 text-text placeholder:text-muted/60 focus:border-accent";
  const field = (name: keyof BoothInput, label: string, opts: { required?: boolean; type?: string; autoComplete?: string; textarea?: boolean; hint?: string } = {}) => {
    const id = `${formId}-${name}`;
    const error = formState.errors[name]?.message as string | undefined;
    const describedBy = [error && `${id}-error`, opts.hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
    const props = { id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, className: input, ...register(name) };
    return (
      <div>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-strong">
          {label}
          {!opts.required && <span className="ml-1 font-normal text-muted">({f("optional")})</span>}
        </label>
        {opts.textarea ? <textarea {...props} rows={3} /> : <input {...props} type={opts.type ?? "text"} autoComplete={opts.autoComplete} required={opts.required} />}
        {opts.hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
            {opts.hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="mt-1 text-sm text-red-300">
            {f(`errors.${error}`)}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
      <div className="glass rounded-[2rem] p-4 sm:p-6">
        <FloorPlanSvg
          plan={plan}
          title={t("planLabel", { event: eventTitle })}
          labels={{ stage: t("stage"), entrance: t("entrance"), escalator: t("escalator") }}
          selected={selected?.code}
          onSelect={(b) => setSelected(b)}
          boothLabel={(b) => `${b.code}, ${statusLabel(b)}${b.brand ? `, ${b.brand}` : ""}`}
          className="h-auto w-full"
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-sm">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{t("legend")}</span>
          {(["available", "reserved", "sold"] as const).map((s) => (
            <span key={s} className="flex items-center gap-2 text-text">
              <span aria-hidden className="size-3.5 rounded-[5px] border" style={{ background: STATUS_FILL[s].fill, borderColor: STATUS_FILL[s].stroke }} />
              {t(s)} ({counts[s]})
            </span>
          ))}
        </div>
        <p className="mt-3 px-1 text-xs text-muted">
          {plan.placeholder && `${common("placeholderNote")} `}
          {t("tour")}
        </p>
      </div>

      <div className="glass rounded-[2rem] p-6 sm:p-7">
        <div aria-live="polite" className="rounded-2xl bg-surface p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">{t("selected")}</p>
          {selected ? (
            <div className="mt-2">
              <p className="display text-4xl text-text-strong">{selected.code}</p>
              <p className="mt-1 text-sm text-muted">
                {statusLabel(selected)} · {t("size", { size: selected.sizeSqm })}
              </p>
              {selected.brand && (
                <p className="mt-2 text-sm">
                  <span className="text-muted">{t("brand")}: </span>
                  <span className="font-semibold text-text-strong">{selected.brand}</span>
                </p>
              )}
              {selected.status !== "available" ? (
                <p className="mt-3 text-sm text-amber-200">{t("unavailable", { status: selected.status })}</p>
              ) : (
                !done && (
                  <button type="button" className="btn btn-primary mt-4 !min-h-10 text-sm" onClick={() => formRef.current?.querySelector("input")?.focus()}>
                    {t("choose")} ↓
                  </button>
                )
              )}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">{t("noneSelected")}</p>
          )}
        </div>

        {done ? (
          <div className="relative mt-6 overflow-hidden rounded-2xl p-6 text-center" role="status">
            <Fireworks />
            <p className="relative text-2xl font-bold text-text-strong">{f("success.title")}</p>
            <p className="relative mx-auto mt-2 max-w-sm text-sm text-muted">{f("success.body")}</p>
            <div className="relative mt-6 flex flex-wrap justify-center gap-3">
              <a href={whatsappUrl} className="btn btn-accent">
                {f("success.whatsapp")}
              </a>
              <Link href="/" className="btn btn-ghost">
                {f("success.back")}
              </Link>
            </div>
          </div>
        ) : (
          <form ref={formRef} onSubmit={onSubmit} noValidate aria-label={t("formTitle")} className="mt-6 space-y-4">
            {field("fullName", f("fullName"), { required: true, autoComplete: "name" })}
            {field("company", f("company"), { required: true, autoComplete: "organization" })}
            {field("whatsapp", f("whatsapp"), { required: true, type: "tel", autoComplete: "tel", hint: f("whatsappHint") })}
            {field("email", f("email"), { type: "email", autoComplete: "email" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("category", f("category"))}
              {field("boothCode", f("boothCode"))}
            </div>
            {field("message", f("message"), { textarea: true })}

            {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
              <label htmlFor={`${formId}-website`}>Website</label>
              <input id={`${formId}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            <div>
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" {...register("consent")} className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" aria-invalid={formState.errors.consent ? true : undefined} />
                <span>
                  {f("consent")}{" "}
                  <Link href="/privacy" target="_blank" className="text-accent underline">
                    {f("privacyLink")}
                  </Link>
                </span>
              </label>
              {formState.errors.consent && <p className="mt-1 text-sm text-red-300">{f("errors.consent")}</p>}
            </div>

            <Turnstile siteKey={publicEnv.turnstileSiteKey} language={locale === "zh-CN" ? "zh-cn" : locale} onToken={setToken} resetKey={resetKey} />

            {formError && (
              <p role="alert" className="rounded-2xl border border-red-400/40 p-3 text-sm text-red-300">
                {formError}
              </p>
            )}

            <button type="submit" disabled={pending} className="btn btn-accent w-full disabled:opacity-60">
              {pending ? f("submitting") : f("submit")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
