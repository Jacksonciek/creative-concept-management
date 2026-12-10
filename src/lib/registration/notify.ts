import "server-only";

/**
 * Staff notification for a new registration (CLAUDE.md 9.1). The email service is not chosen
 * yet, so this posts to an optional webhook (e.g. an email/automation service). Failures are
 * logged and never block the registration, which is already stored.
 */
export async function notifyStaff(summary: { id: string; intent: string; fullName: string; event?: string }) {
  const url = process.env.STAFF_NOTIFY_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // Only a minimal summary: staff open the full record in Supabase.
      body: JSON.stringify({ type: "registration.created", ...summary }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("[notify] staff notification failed", error);
  }
}
