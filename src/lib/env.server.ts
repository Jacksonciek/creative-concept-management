import "server-only";

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const serverEnv = {
  get turnstileSecretKey() {
    return required("TURNSTILE_SECRET_KEY", process.env.TURNSTILE_SECRET_KEY);
  },
  get resend() {
    return {
      resendApiKey: required("RESEND_API_KEY", process.env.RESEND_API_KEY),
      notifyTo: required("BOOTH_NOTIFY_TO", process.env.BOOTH_NOTIFY_TO),
      // Resend's shared test sender works before the domain is verified (it can only send to
      // the Resend account owner's own address).
      notifyFrom: process.env.BOOTH_NOTIFY_FROM || "CCM Website <onboarding@resend.dev>",
    };
  },
};
