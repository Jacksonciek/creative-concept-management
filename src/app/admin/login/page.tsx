import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const t = await getTranslations("Admin.login");
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-xl font-semibold text-text-strong">{t("title")}</h1>
        {/* searchParams is request data: read it inside Suspense so the shell stays static. */}
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithError searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginFormWithError({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { error } = await searchParams;
  return <LoginForm initialError={error === "notStaff" ? "notStaff" : undefined} />;
}
