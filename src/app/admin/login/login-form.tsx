"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signIn } from "../actions";

export function LoginForm({ initialError }: { initialError?: string }) {
  const t = useTranslations("Admin.login");
  const [state, action, pending] = useActionState(signIn, initialError ? { error: initialError } : undefined);

  return (
    <form action={action} className="mt-6 space-y-4">
      <label className="block text-sm">
        <span className="mb-1 block text-muted">{t("email")}</span>
        <input name="email" type="email" required autoComplete="username" className="input" />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-muted">{t("password")}</span>
        <input name="password" type="password" required autoComplete="current-password" className="input" />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm text-red-300">
          {t(state.error === "notStaff" ? "notStaff" : "invalid")}
        </p>
      )}
      <button disabled={pending} className="bg-gradient-accent w-full rounded-xl px-4 py-2.5 font-semibold disabled:opacity-60">
        {pending ? t("submitting") : t("submit")}
      </button>
    </form>
  );
}
