import type { Metadata } from "next";
import { Suspense } from "react";
import { NextIntlClientProvider } from "next-intl";
import "../globals.css";

export const metadata: Metadata = {
  title: "Admin | Creative Concept Management",
  robots: { index: false, follow: false },
};

// Second root layout: the admin is not localized (CLAUDE.md 5) and is Indonesian only (9.13).
export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="id" className="antialiased">
      <body className="min-h-dvh bg-canvas">
        <NextIntlClientProvider>
          {/* Admin pages read the session (cookies): dynamic, so they stream inside Suspense. */}
          <Suspense fallback={<div className="p-8 text-muted">…</div>}>{children}</Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
