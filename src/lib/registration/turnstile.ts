import "server-only";
import { serverEnv } from "@/lib/env.server";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Server-side Turnstile verification (CLAUDE.md section 4, anti-spam). */
export async function verifyTurnstile(token: string, remoteIp?: string): Promise<boolean> {
  const body = new URLSearchParams({ secret: serverEnv.turnstileSecretKey, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const res = await fetch(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error("[turnstile] verification request failed", error);
    return false;
  }
}
