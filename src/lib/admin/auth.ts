import "server-only";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

/**
 * Re-checks staff access inside every admin page, Server Action and Route Handler
 * (CLAUDE.md 6.8). Staff = authenticated user with a `profiles` row.
 */
export async function requireStaff() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: isStaff, error } = await supabase.rpc("is_staff");
  if (error || !isStaff) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=notStaff");
  }
  return { supabase, user };
}

/** For Server Actions that must return a result instead of redirecting. */
export async function staffOrNull() {
  const supabase = await createSessionClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: isStaff } = await supabase.rpc("is_staff");
  return isStaff ? { supabase, user } : null;
}
