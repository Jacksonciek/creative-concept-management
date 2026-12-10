"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch, type Control, type UseFormRegister } from "react-hook-form";
import { eventSchema, type EventFormInput } from "@/lib/admin/event-schema";
import type { Lookups } from "@/lib/admin/lookups";
import { deleteEvent, saveEvent } from "@/app/admin/actions";
import { ConfirmButton } from "./confirm-dialog";

const LANGS = [
  { key: "id", label: "ID" },
  { key: "en", label: "EN" },
  { key: "zh-CN", label: "中文" },
] as const;
type Lang = (typeof LANGS)[number]["key"];

const EMPTY_I18N = { id: "", en: "", "zh-CN": "" };
const EMPTY: EventFormInput = {
  slug: "",
  title: EMPTY_I18N,
  summary: EMPTY_I18N,
  description: EMPTY_I18N,
  eventTypeId: "",
  cityId: "",
  scopeIds: [],
  venueName: "",
  venueAddress: "",
  venueLat: "",
  venueLng: "",
  mapUrl: "",
  startDate: "",
  endDate: "",
  clientName: "",
  visitorsCount: "",
  exhibitorsCount: "",
  boothCount: "",
  isPublished: false,
  isFeatured: false,
  registrationOpen: false,
};

export function EventForm({ id, lookups, initial = EMPTY }: { id: string | null; lookups: Lookups; initial?: EventFormInput }) {
  const t = useTranslations("Admin.eventForm");
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("id");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const { register, handleSubmit, control, formState, setError } = useForm<EventFormInput>({
    resolver: zodResolver(eventSchema, undefined, { raw: true }),
    defaultValues: initial,
  });

  const err = (name: string) => {
    const path = name.split(".");
    let node: unknown = formState.errors;
    for (const p of path) node = (node as Record<string, unknown> | undefined)?.[p];
    const message = (node as { message?: string } | undefined)?.message;
    return message ? t(`errors.${message}`) : undefined;
  };

  const onSubmit = handleSubmit((values) => {
    setStatus(null);
    startTransition(async () => {
      const result = await saveEvent(id, values);
      if (result.ok) {
        setStatus({ kind: "ok", text: t("saved") });
        if (!id) router.push(`/admin/events/${result.id}/media`);
        else router.refresh();
        return;
      }
      for (const [name, key] of Object.entries(result.fieldErrors ?? {})) {
        setError(name as keyof EventFormInput, { message: key });
      }
      setStatus({ kind: "error", text: t(result.error === "invalid" ? "errors.required" : "errors.server") });
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-10">
      <fieldset className="space-y-4 rounded-2xl border border-border p-6">
        <legend className="px-2 text-sm text-muted">{t("langTabs")}</legend>
        <LangTabs control={control} lang={lang} onChange={setLang} missingLabel={t("missing")} />
        <TranslatableField register={register} lang={lang} name="title" label={t("titleField")} error={err(`title.${lang}`)} required />
        <TranslatableField register={register} lang={lang} name="summary" label={t("summary")} multiline rows={2} />
        <TranslatableField register={register} lang={lang} name="description" label={t("description")} multiline rows={8} />
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <Field label={t("slug")} hint={t("slugHint")} error={err("slug")}>
          <input {...register("slug")} className="input" aria-invalid={!!err("slug") || undefined} />
        </Field>
        <Field label={t("clientName")}>
          <input {...register("clientName")} className="input" />
        </Field>
        <Field label={t("eventType")}>
          <select {...register("eventTypeId")} className="input">
            <option value="">{t("none")}</option>
            {lookups.eventTypes.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("city")}>
          <select {...register("cityId")} className="input">
            <option value="">{t("none")}</option>
            {lookups.cities.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("startDate")} error={err("startDate")}>
          <input type="date" {...register("startDate")} className="input" />
        </Field>
        <Field label={t("endDate")} error={err("endDate")}>
          <input type="date" {...register("endDate")} className="input" />
        </Field>
        <Field label={t("venueName")}>
          <input {...register("venueName")} className="input" />
        </Field>
        <Field label={t("venueAddress")}>
          <input {...register("venueAddress")} className="input" />
        </Field>
        <Field label={t("venueLat")} error={err("venueLat")}>
          <input inputMode="decimal" {...register("venueLat")} className="input" />
        </Field>
        <Field label={t("venueLng")} error={err("venueLng")}>
          <input inputMode="decimal" {...register("venueLng")} className="input" />
        </Field>
        <Field label={t("mapUrl")} error={err("mapUrl")}>
          <input type="url" {...register("mapUrl")} className="input" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t("visitorsCount")} error={err("visitorsCount")}>
            <input inputMode="numeric" {...register("visitorsCount")} className="input" />
          </Field>
          <Field label={t("exhibitorsCount")} error={err("exhibitorsCount")}>
            <input inputMode="numeric" {...register("exhibitorsCount")} className="input" />
          </Field>
          <Field label={t("boothCount")} error={err("boothCount")}>
            <input inputMode="numeric" {...register("boothCount")} className="input" />
          </Field>
        </div>
      </div>

      <fieldset>
        <legend className="mb-3 text-sm font-medium text-text-strong">{t("scopes")}</legend>
        <div className="flex flex-wrap gap-4">
          {lookups.scopes.map((s) => (
            <label key={s.value} className="flex items-center gap-2 text-sm">
              <input type="checkbox" value={s.value} {...register("scopeIds")} />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-wrap gap-6 rounded-2xl border border-border p-6">
        {(["isPublished", "isFeatured", "registrationOpen"] as const).map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register(name)} />
            {t(name)}
          </label>
        ))}
        <p className="w-full text-xs text-muted">
          {t("cover")}: {t("coverHint")}
        </p>
      </fieldset>

      {status && (
        <p role={status.kind === "error" ? "alert" : "status"} className={status.kind === "error" ? "text-red-300" : "text-accent"}>
          {status.text}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button disabled={pending} className="bg-gradient-accent rounded-xl px-6 py-2.5 font-semibold disabled:opacity-60">
          {pending ? t("saving") : t("save")}
        </button>
        {id && (
          <ConfirmButton
            label={t("delete")}
            title={t("deleteConfirmTitle")}
            body={t("deleteConfirmBody")}
            cancelLabel={t("cancel")}
            confirmLabel={t("confirmDelete")}
            disabled={pending}
            onConfirm={() =>
              startTransition(async () => {
                const result = await deleteEvent(id);
                if (result.ok) router.push("/admin");
                else setStatus({ kind: "error", text: t("errors.server") });
              })
            }
          />
        )}
      </div>
    </form>
  );
}

function LangTabs({
  control,
  lang,
  onChange,
  missingLabel,
}: {
  control: Control<EventFormInput>;
  lang: Lang;
  onChange: (l: Lang) => void;
  missingLabel: string;
}) {
  const title = useWatch({ control, name: "title" });
  return (
    <div role="tablist" className="flex gap-2">
      {LANGS.map((l) => {
        // Visible marker when a translation is missing (CLAUDE.md 6.11).
        const missing = l.key !== "id" && !title?.[l.key]?.trim();
        return (
          <button
            key={l.key}
            type="button"
            role="tab"
            aria-selected={lang === l.key}
            onClick={() => onChange(l.key)}
            className={`rounded-lg px-3 py-1.5 text-sm ${lang === l.key ? "bg-accent/20 text-accent" : "border border-border text-muted"}`}
          >
            {l.label}
            {missing && <span className="ml-1.5 text-xs text-amber-300">({missingLabel})</span>}
          </button>
        );
      })}
    </div>
  );
}

function TranslatableField({
  register,
  lang,
  name,
  label,
  error,
  required,
  multiline,
  rows,
}: {
  register: UseFormRegister<EventFormInput>;
  lang: Lang;
  name: "title" | "summary" | "description";
  label: string;
  error?: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
}) {
  const field = `${name}.${lang}` as const;
  const props = { ...register(field), className: "input", lang, "aria-invalid": error ? true : undefined };
  return (
    <Field label={`${label}${required && lang === "id" ? " *" : ""}`} error={error}>
      {/* key forces a fresh element per language so values never bleed between tabs */}
      {multiline ? <textarea key={field} rows={rows} {...props} /> : <input key={field} {...props} />}
    </Field>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-text-strong">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-red-300">{error}</span>}
    </label>
  );
}
