"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  CreateJobPayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { JobStatus } from "@/lib/supabase/enums";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import { createJobSchema, jobStatusSchema } from "@/modules/jobs";

export async function createJobAction(
  input: CreateJobPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập để đăng tin." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: channel } = await supabase
    .from("channels")
    .select("store_address, district, city")
    .eq("id", input.channelId)
    .single();

  if (!channel) {
    return { ok: false, message: "Không tìm thấy kênh cửa hàng." };
  }

  const workLocation = `${channel.store_address}, ${channel.district}, ${channel.city}`;
  const parsed = createJobSchema.safeParse({
    channelId: input.channelId,
    title: input.title,
    roleType: input.roleType,
    description: input.description,
    employmentType: input.employmentType,
    payRateAmount: input.payRateAmount,
    payRateCurrency: "VND",
    payUnit: input.payUnit,
    scheduleSummary: input.scheduleSummary,
    workLocation,
    slotsAvailable: input.slotsAvailable,
  });

  if (!parsed.success) {
    return { ok: false, message: "Dữ liệu tin tuyển dụng không hợp lệ." };
  }

  const requirements = input.requirementsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);

  const { error } = await supabase.from("jobs").insert({
    channel_id: parsed.data.channelId,
    title: parsed.data.title,
    role_type: parsed.data.roleType,
    description: parsed.data.description,
    requirements,
    employment_type: parsed.data.employmentType,
    pay_rate_amount: parsed.data.payRateAmount,
    pay_rate_currency: parsed.data.payRateCurrency,
    pay_unit: parsed.data.payUnit,
    schedule_summary: parsed.data.scheduleSummary,
    work_location: parsed.data.workLocation,
    slots_available: parsed.data.slotsAvailable,
    status: "open",
    published_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/business");
  revalidatePath("/");
  return { ok: true, message: "Đã đăng tin tuyển dụng mới." };
}

export async function setJobStatusAction(
  jobId: string,
  status: JobStatus,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập." };
  }

  const parsedStatus = jobStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { ok: false, message: "Trạng thái không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("jobs")
    .update({ status: parsedStatus.data })
    .eq("id", jobId);

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/business");
  revalidatePath("/");
  return { ok: true, message: "Đã cập nhật trạng thái tin tuyển dụng." };
}
