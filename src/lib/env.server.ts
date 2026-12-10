import "server-only";

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const serverEnv = {
  get supabaseSecretKey() {
    return required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);
  },
  get turnstileSecretKey() {
    return required("TURNSTILE_SECRET_KEY", process.env.TURNSTILE_SECRET_KEY);
  },
};
