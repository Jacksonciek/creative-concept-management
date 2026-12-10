import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { isAppLocale, locales } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { Splash } from "@/components/motion/splash";
import { MOTION_BOOT_SCRIPT, SPLASH_BOOT_SCRIPT } from "@/components/motion/boot";
import { PageTransition } from "@/components/motion/page-transition";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { OrganizationJsonLd } from "@/components/seo/json-ld";
import "../globals.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: { default: `${t("siteName")} | ${t("home")}`, template: `%s | ${t("siteName")}` },
    description: t("description"),
    openGraph: { siteName: t("siteName"), type: "website" },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!isAppLocale(locale)) notFound();
  const t = await getTranslations("Nav");

  return (
    <html lang={locale} className="antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT + SPLASH_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
          >
            {t("skipToContent")}
          </a>
          <Splash />
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <WhatsAppFloat />
          <PageTransition />
          <RevealObserver />
          <OrganizationJsonLd />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
