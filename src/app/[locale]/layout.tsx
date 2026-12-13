import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { isAppLocale, locales } from "@/i18n/routing";
import { publicEnv } from "@/lib/env";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { LiquidGlassDefs } from "@/components/site/liquid-glass-defs";
import { LogoMark } from "@/components/site/logo";
import { Splash } from "@/components/motion/splash";
import { MOTION_BOOT_SCRIPT, SPLASH_BOOT_SCRIPT } from "@/components/motion/boot";
import { BackgroundLines } from "@/components/motion/background-lines";
import { PageTransition } from "@/components/motion/page-transition";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { OrganizationJsonLd } from "@/components/seo/json-ld";
import "../globals.css";

// Plus Jakarta Sans: a typeface commissioned for Jakarta, fitting a Medan EO moving into
// Jakarta. Instrument Serif italic for accent lines. Both self-hosted by next/font.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: { default: t("titleDefault"), template: `%s | ${t("siteName")}` },
    description: t("description"),
    applicationName: t("siteName"),
    openGraph: { siteName: t("siteName"), type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!isAppLocale(locale)) notFound();
  const t = await getTranslations("Nav");

  return (
    <html lang={locale} data-scroll-behavior="smooth" className={`${jakarta.variable} ${instrument.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT + SPLASH_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2"
          >
            {t("skipToContent")}
          </a>
          <LiquidGlassDefs />
          <BackgroundLines />
          <Splash logo={<LogoMark tone="light" className="h-auto w-28" priority />} />
          <SiteHeader logo={<LogoMark className="h-8 w-auto sm:h-9" priority />} />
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
