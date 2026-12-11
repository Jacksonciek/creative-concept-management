import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env.server";

export type BoothRegistration = {
  event: string;
  boothCode?: string;
  fullName: string;
  company: string;
  whatsapp: string;
  email?: string;
  category?: string;
  message?: string;
  locale: string;
  consentVersion: string;
};

function escape(text: string) {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Emails a new booth registration to the EO (owner decision, 2026-12-11: no database, email
 * only). Returns false when sending failed so the form can show an error.
 */
export async function emailBoothRegistration(r: BoothRegistration): Promise<boolean> {
  const { resendApiKey, notifyTo, notifyFrom } = serverEnv.resend;
  const rows: [string, string | undefined][] = [
    ["Event", r.event],
    ["Booth", r.boothCode],
    ["Nama", r.fullName],
    ["Brand / perusahaan", r.company],
    ["WhatsApp", `+${r.whatsapp} (https://wa.me/${r.whatsapp})`],
    ["Email", r.email],
    ["Kategori", r.category],
    ["Pesan", r.message],
    ["Bahasa", r.locale],
    ["Persetujuan", `${new Date().toISOString()} (versi ${r.consentVersion})`],
  ];
  const filled = rows.filter((row): row is [string, string] => Boolean(row[1]));
  const text = filled.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html = `<table cellpadding="6" style="font-family:sans-serif;font-size:14px">${filled
    .map(([k, v]) => `<tr><td style="color:#555">${escape(k)}</td><td><strong>${escape(v)}</strong></td></tr>`)
    .join("")}</table>`;

  try {
    const resend = new Resend(resendApiKey);
    const { error } = await resend.emails.send({
      from: notifyFrom,
      to: notifyTo,
      replyTo: r.email,
      subject: `Pendaftaran booth ${r.boothCode ?? ""} · ${r.event} · ${r.company}`.replace(/\s+/g, " "),
      text,
      html,
    });
    if (error) {
      console.error("[notify] Resend rejected the email", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[notify] sending failed", error);
    return false;
  }
}
