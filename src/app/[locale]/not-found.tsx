import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <section className="relative mx-auto flex min-h-[80svh] max-w-3xl flex-col items-center justify-center px-6 py-32 text-center">
      <p aria-hidden className="display text-gradient text-8xl sm:text-9xl">404</p>
      <h1 className="display mt-6 text-3xl text-text-strong sm:text-4xl">{t("title")}</h1>
      <p className="mt-4 text-muted">{t("body")}</p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">
          {t("home")}
        </Link>
      </div>
    </section>
  );
}
