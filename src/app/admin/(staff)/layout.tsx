import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireStaff } from "@/lib/admin/auth";
import { signOut } from "../actions";

export default async function StaffLayout({ children }: LayoutProps<"/admin">) {
  const [{ user }, t] = await Promise.all([requireStaff(), getTranslations("Admin")]);
  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-3">
          <Link href="/admin" className="mr-auto font-semibold text-text-strong">
            {t("title")}
          </Link>
          <Link href="/admin" className="text-sm text-muted hover:text-text">
            {t("nav.events")}
          </Link>
          <a href="/" target="_blank" rel="noopener noreferrer" className="text-sm text-muted hover:text-text">
            {t("nav.viewSite")}
          </a>
          <span className="text-xs text-muted">{user.email}</span>
          <form action={signOut}>
            <button className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-white/5">{t("nav.logout")}</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
