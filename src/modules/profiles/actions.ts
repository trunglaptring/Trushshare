"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  UpdateAccountPayload,
  UpdateWorkerProfilePayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import {
  updatePrivateContactSchema,
  updateProfileSchema,
  updateWorkerProfileSchema,
} from "@/modules/profiles";

export async function updateAccountDetailsAction(
  input: UpdateAccountPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập để cập nhật tài khoản." };
  }

  const profileParsed = updateProfileSchema.safeParse({
    fullName: input.fullName,
    displayName: input.displayName,
  });
  const contactParsed = updatePrivateContactSchema.safeParse({
    phone: input.privatePhone,
    contactEmail: input.privateEmail,
  });

  if (!profileParsed.success || !contactParsed.success) {
    return { ok: false, message: "Dữ liệu tài khoản không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();

  const { error: profileError } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: profileParsed.data.fullName,
    display_name: profileParsed.data.displayName ?? null,
  });

  if (profileError) {
    return { ok: false, message: mapDatabaseError(profileError) };
  }

  const { error: contactError } = await supabase
    .from("user_private_contacts")
    .upsert({
      user_id: user.id,
      phone: contactParsed.data.phone,
      contact_email: contactParsed.data.contactEmail ?? null,
    });

  if (contactError) {
    return { ok: false, message: mapDatabaseError(contactError) };
  }

  revalidatePath("/account");
  return { ok: true, message: "Đã cập nhật thông tin tài khoản." };
}

export async function updateWorkerProfileAction(
  input: UpdateWorkerProfilePayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập để cập nhật hồ sơ." };
  }

  const skills = input.skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 15);

  const parsed = updateWorkerProfileSchema.safeParse({
    bio: input.bio,
    availabilitySummary: input.availabilitySummary,
    isStudent: input.isStudent,
    skills,
  });

  if (!parsed.success) {
    return { ok: false, message: "Dữ liệu hồ sơ ứng viên không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("worker_profiles").upsert({
    user_id: user.id,
    headline: input.headline.trim(),
    bio: parsed.data.bio ?? null,
    location_summary: input.schoolOrDistrict.trim(),
    availability_summary: parsed.data.availabilitySummary ?? null,
    is_student: parsed.data.isStudent,
    skills: parsed.data.skills,
  });

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/worker");
  return { ok: true, message: "Đã lưu hồ sơ người tìm việc." };
}
