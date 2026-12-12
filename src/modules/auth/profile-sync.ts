import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";

export const REMEMBER_ME_COOKIE = "fnb_remember_session";
export const ACTIVE_ROLE_COOKIE = "fnb_active_role";

function deriveFullName(user: User, explicitFullName?: string): string {
  const fromArg = explicitFullName?.trim();
  if (fromArg && fromArg.length >= 2) {
    return fromArg.slice(0, 120);
  }

  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  if (metaName.length >= 2) {
    return metaName.slice(0, 120);
  }

  const emailPrefix = (user.email ?? "").split("@")[0]?.trim() ?? "";
  if (emailPrefix.length >= 2) {
    return emailPrefix.slice(0, 120);
  }

  return "Thành viên F&B";
}

/**
 * Safely ensures `public.profiles` and `public.worker_profiles` exist for an
 * authenticated user without creating duplicate records if a row or DB trigger
 * already created them.
 *
 * Uses only RLS-compliant user operations (never service role).
 */
export async function ensureAuthenticatedProfile(
  supabase: SupabaseClient<Database>,
  user: User,
  explicitFullName?: string,
): Promise<void> {
  const fullName = deriveFullName(user, explicitFullName);

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!existingProfile) {
    await supabase.from("profiles").insert({
      id: user.id,
      full_name: fullName,
      display_name: fullName.slice(0, 80),
    });
  }

  // Every user can participate as both worker and business owner at any time;
  // initializing worker_profiles prevents FK failures when applying for jobs
  // without restricting business creation or role switching.
  const { data: existingWorker } = await supabase
    .from("worker_profiles")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existingWorker) {
    await supabase.from("worker_profiles").insert({
      user_id: user.id,
      verification_status: "pending",
    });
  }
}
