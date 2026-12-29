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

export const PROFILE_FIELDS = "id, full_name, display_name";
export const WORKER_FIELDS =
  "user_id, headline, bio, is_student, location_summary, availability_summary, skills";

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
) {
  const readProfile = () =>
    supabase.from("profiles").select(PROFILE_FIELDS).eq("id", user.id).maybeSingle();
  const readWorker = () =>
    supabase.from("worker_profiles").select(WORKER_FIELDS).eq("user_id", user.id).maybeSingle();
  const [profileResult, workerResult] = await Promise.all([readProfile(), readWorker()]);
  if (profileResult.error || workerResult.error) return null;

  let profile = profileResult.data;
  let worker = workerResult.data;
  // Follow foreign key order. If another sign-in won the race, use its row
  // without overwriting any existing profile fields.
  if (!profile) {
    const fullName = deriveFullName(user, explicitFullName);
    const result = await supabase.from("profiles").insert({
      id: user.id,
      full_name: fullName,
      display_name: fullName.slice(0, 80),
    }).select(PROFILE_FIELDS).single();
    profile = result.error?.code === "23505" ? (await readProfile()).data : result.data;
    if (!profile) return null;
  }

  if (!worker) {
    const result = await supabase.from("worker_profiles").insert({
      user_id: user.id,
      verification_status: "pending",
    }).select(WORKER_FIELDS).single();
    worker = result.error?.code === "23505" ? (await readWorker()).data : result.data;
    if (!worker) return null;
  }
  return { profile, worker };
}
