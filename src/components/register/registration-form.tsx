"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { useForm, type FieldValues } from "react-hook-form";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { schemas, type Intent } from "@/lib/registration/schema";
import { submitRegistration } from "@/app/[locale]/register/actions";
import { Turnstile } from "./turnstile";
import { Fireworks } from "@/components/motion/fireworks";

export type EventOption = { slug: string; title: string };
export type SelectOption = { value: string; label: string };

type FieldSpec =
  | { name: string; kind: "text" | "email" | "tel" | "textarea"; required?: boolean; autoComplete?: string }
  | { name: string; kind: "select"; required?: boolean; options: SelectOption[]; placeholderKey?: string };

const FIELD_LABEL: Record<string, string> = {
  fullName: "fullName",
  whatsapp: "whatsapp",
  email: "email",
  city: "city",
  company: "company",
  category: "category",
  event: "event",
  boothCode: "boothCode",
  eventType: "eventType",
  approximateDate: "approximateDate",
  message: "message",
};

function fieldsFor(intent: Intent, events: EventOption[], eventTypes: SelectOption[]): FieldSpec[] {
  const eventField: FieldSpec = {
    name: "event",
    kind: "select",
    required: true,
    options: events.map((e) => ({ value: e.slug, label: e.title })),
    placeholderKey: "eventPlaceholder",
  };
  const base: FieldSpec[] = [
    { name: "fullName", kind: "text", required: true, autoComplete: "name" },
    { name: "whatsapp", kind: "tel", required: true, autoComplete: "tel" },
  ];
  switch (intent) {
    case "visitor":
      return [eventField, ...base, { name: "email", kind: "email", autoComplete: "email" }, { name: "city", kind: "text", autoComplete: "address-level2" }];
    case "exhibitor":
      return [
        eventField,
        ...base,
        { name: "company", kind: "text", required: true, autoComplete: "organization" },
        { name: "category", kind: "text" },
        { name: "email", kind: "email", autoComplete: "email" },
        { name: "boothCode", kind: "text" },
        { name: "message", kind: "textarea" },
      ];
    case "client":
      return [
        ...base,
        { name: "company", kind: "text", autoComplete: "organization" },
        { name: "email", kind: "email", autoComplete: "email" },
        { name: "eventType", kind: "select", options: eventTypes, placeholderKey: "choose" },
        { name: "city", kind: "text", autoComplete: "address-level2" },
        { name: "approximateDate", kind: "text" },
        { name: "message", kind: "textarea" },
      ];
  }
}

export function RegistrationForm({
  intent,
  events = [],
  eventTypes = [],
  whatsappUrl,
}: {
  intent: Intent;
  events?: EventOption[];
  eventTypes?: SelectOption[];
  whatsappUrl: string;
}) {
  const t = useTranslations("Form");
  const locale = useLocale() as AppLocale;
  const search = useSearchParams();
  const formId = useId();
  const [pending, startTransition] = useTransition();
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const prefillEvent = search.get("event") ?? "";
  const form = useForm<FieldValues>({
    resolver: zodResolver(schemas[intent] as never, undefined, { raw: true }) as never,
    defaultValues: {
      event: events.some((e) => e.slug === prefillEvent) ? prefillEvent : "",
      boothCode: search.get("booth") ?? "",
      consent: false,
    },
  });
  const { register, handleSubmit, formState, setError } = form;
  const fields = fieldsFor(intent, events, eventTypes);

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    if (!token) {
      setFormError(t("errors.captcha"));
      return;
    }
    const honeypot = (document.getElementById(`${formId}-website`) as HTMLInputElement | null)?.value ?? "";
    startTransition(async () => {
      const result = await submitRegistration({ intent, locale, turnstileToken: token, website: honeypot }, values);
      // Turnstile tokens are single-use: always get a fresh one.
      setToken("");
      setResetKey((k) => k + 1);
      if (result.ok) {
        setDone(true);
        window.scrollTo({ top: 0 });
        return;
      }
      if (result.fieldErrors) {
        for (const [name, key] of Object.entries(result.fieldErrors)) setError(name, { message: key });
      }
      setFormError(result.error === "invalid" ? null : t(`errors.${result.error}`));
    });
  });

  if (done) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-border p-10 text-center" role="status">
        <Fireworks />
        <h2 className="relative text-3xl font-semibold text-text-strong">{t("success.title")}</h2>
        <p className="relative mx-auto mt-3 max-w-md text-muted">{t("success.body")}</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="bg-gradient-accent rounded-xl px-6 py-3 font-semibold">
            {t("success.whatsapp")}
          </a>
          <Link href="/" className="rounded-xl border border-border px-6 py-3 font-semibold hover:bg-white/5">
            {t("success.back")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {fields.map((field) => {
        const id = `${formId}-${field.name}`;
        const error = formState.errors[field.name]?.message as string | undefined;
        const describedBy = [error && `${id}-error`, field.name === "whatsapp" && `${id}-hint`].filter(Boolean).join(" ") || undefined;
        const common = {
          id,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
          className: "w-full rounded-xl border border-border bg-surface px-4 py-3 text-text placeholder:text-muted/60",
          ...register(field.name),
        };
        return (
          <div key={field.name}>
            <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-text-strong">
              {t(FIELD_LABEL[field.name])}
              {!field.required && <span className="ml-1 font-normal text-muted">({t("optional")})</span>}
            </label>
            {field.kind === "select" ? (
              <select {...common} required={field.required}>
                <option value="">{field.placeholderKey ? t(field.placeholderKey) : ""}</option>
                {field.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : field.kind === "textarea" ? (
              <textarea {...common} rows={4} />
            ) : (
              <input {...common} type={field.kind} inputMode={field.kind === "tel" ? "tel" : undefined} autoComplete={field.autoComplete} required={field.required} />
            )}
            {field.name === "whatsapp" && (
              <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
                {t("whatsappHint")}
              </p>
            )}
            {error && (
              <p id={`${id}-error`} className="mt-1 text-sm text-red-300">
                {t(`errors.${error}`)}
              </p>
            )}
          </div>
        );
      })}

      {/* Honeypot: hidden from people and assistive tech, bots tend to fill it. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label htmlFor={`${formId}-website`}>Website</label>
        <input id={`${formId}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" {...register("consent")} className="mt-1 size-4 accent-[var(--color-accent)]" aria-invalid={formState.errors.consent ? true : undefined} />
          <span>
            {t("consent")}{" "}
            <Link href="/privacy" target="_blank" className="text-accent underline">
              {t("privacyLink")}
            </Link>
          </span>
        </label>
        {formState.errors.consent && <p className="mt-1 text-sm text-red-300">{t("errors.consent")}</p>}
      </div>

      <Turnstile siteKey={publicEnv.turnstileSiteKey} language={locale === "zh-CN" ? "zh-cn" : locale} onToken={setToken} resetKey={resetKey} />

      {formError && (
        <p role="alert" className="rounded-xl border border-red-400/40 p-3 text-sm text-red-300">
          {formError}
        </p>
      )}

      <button type="submit" disabled={pending} className="bg-gradient-accent w-full rounded-xl px-6 py-3.5 font-semibold disabled:opacity-60 sm:w-auto">
        {pending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
