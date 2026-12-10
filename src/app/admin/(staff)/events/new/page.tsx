import { getTranslations } from "next-intl/server";
import { requireStaff } from "@/lib/admin/auth";
import { loadLookups } from "@/lib/admin/lookups";
import { EventForm } from "@/components/admin/event-form";

export default async function NewEventPage() {
  const [{ supabase }, t] = await Promise.all([requireStaff(), getTranslations("Admin.eventForm")]);
  const lookups = await loadLookups(supabase);
  return (
    <>
      <h1 className="text-2xl font-semibold text-text-strong">{t("createTitle")}</h1>
      <EventForm id={null} lookups={lookups} />
    </>
  );
}
