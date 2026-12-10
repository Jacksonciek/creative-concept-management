import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { INTENTS } from "@/lib/registration/schema";
import { alternatesFor } from "@/lib/seo";
import { PageHeader } from "@/components/sections/page-header";
import { Container } from "@/components/sections/section-heading";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return { title: t("register"), alternates: await alternatesFor("/register") };
}

/** Intent selector: "Saya ingin..." (CLAUDE.md 5, 6.5). */
export default async function RegisterPage() {
  const t = await getTranslations("Register");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Container className="py-12">
        <ul className="grid gap-4 md:grid-cols-3">
          {INTENTS.map((intent) => (
            <li key={intent}>
              <Link
                href={`/register/${intent}`}
                className="glass block h-full rounded-2xl p-8 transition-colors hover:border-accent"
              >
                <h2 className="text-xl font-semibold text-text-strong">{t(`${intent}.title`)}</h2>
                <p className="mt-2 text-muted">{t(`${intent}.body`)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
