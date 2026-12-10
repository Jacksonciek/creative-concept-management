import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/sections/section-heading";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <Container className="py-32 text-center">
      <h1 className="text-4xl font-semibold text-text-strong">{t("title")}</h1>
      <p className="mt-4 text-muted">{t("body")}</p>
      <Link href="/" className="bg-gradient-accent mt-8 inline-block rounded-xl px-6 py-3 font-semibold">
        {t("home")}
      </Link>
    </Container>
  );
}
