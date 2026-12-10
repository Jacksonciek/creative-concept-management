import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { requireStaff } from "@/lib/admin/auth";
import { eventPhase, todayInJakarta } from "@/lib/events/phase";

export default async function AdminEventsPage() {
  const [{ supabase }, t] = await Promise.all([requireStaff(), getTranslations("Admin")]);
  const { data: events, error } = await supabase
    .from("events")
    .select("id, slug, title_i18n, start_date, end_date, is_published, is_featured, registration_open")
    .order("start_date", { ascending: false });
  if (error) throw error;
  const today = todayInJakarta();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-text-strong">{t("events.title")}</h1>
        <Link href="/admin/events/new" className="bg-gradient-accent rounded-xl px-4 py-2 font-semibold">
          {t("events.new")}
        </Link>
      </div>
      {events.length === 0 ? (
        <p className="mt-8 text-muted">{t("events.empty")}</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">{t("events.colTitle")}</th>
                <th className="px-4 py-3 font-medium">{t("events.colDates")}</th>
                <th className="px-4 py-3 font-medium">{t("events.colPhase")}</th>
                <th className="px-4 py-3 font-medium">{t("events.colStatus")}</th>
                <th className="px-4 py-3 font-medium">{t("events.colActions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-medium text-text-strong">{e.title_i18n.id}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">
                    {e.start_date}
                    {e.end_date !== e.start_date && ` – ${e.end_date}`}
                  </td>
                  <td className="px-4 py-3">{t(`phase.${eventPhase(e.start_date, e.end_date, today)}`)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge on={e.is_published}>{e.is_published ? t("events.published") : t("events.draft")}</Badge>
                      {e.is_featured && <Badge on>{t("events.featured")}</Badge>}
                      {e.registration_open && <Badge on>{t("events.registrationOpen")}</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <Link href={`/admin/events/${e.id}`} className="text-accent hover:underline">
                        {t("events.edit")}
                      </Link>
                      <Link href={`/admin/events/${e.id}/media`} className="text-accent hover:underline">
                        {t("events.media")}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Badge({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs ${on ? "bg-accent/15 text-accent" : "bg-white/10 text-muted"}`}>
      {children}
    </span>
  );
}
