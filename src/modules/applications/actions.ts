"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  ApplicationDecision,
  SubmitApplicationPayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import { submitApplicationSchema } from "@/modules/applications";

export async function submitApplicationAction(
  input: SubmitApplicationPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập để gửi đơn ứng tuyển." };
  }

  const parsed = submitApplicationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Thông tin ứng tuyển không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("applications").insert({
    job_id: parsed.data.jobId,
    worker_id: user.id,
    cover_note: parsed.data.coverNote ?? null,
    availability_note: parsed.data.availabilityNote ?? null,
    status: "pending",
  });

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/applications");
  revalidatePath(`/jobs/${parsed.data.jobId}`);
  return { ok: true, message: "Đã gửi đơn ứng tuyển thành công." };
}

export async function withdrawApplicationAction(
  applicationId: string,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId);

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/applications");
  return { ok: true, message: "Đã rút đơn ứng tuyển." };
}

export async function decideApplicationAction(
  applicationId: string,
  decision: ApplicationDecision,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("applications")
    .update({ status: decision })
    .eq("id", applicationId);

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  if (decision === "accepted") {
    // DB trigger enforce_transaction_from_accepted_application derives all agreed
    // terms, parties, and initial lifecycle fields authoritatively from DB records.
    const { data: appRow } = await supabase
      .from("applications")
      .select(
        "id, job_id, worker_id, agreed_pay_rate_amount, agreed_pay_rate_currency, agreed_pay_unit, agreed_schedule_summary",
      )
      .eq("id", applicationId)
      .single();

    if (appRow) {
      await supabase.from("work_transactions").insert({
        application_id: appRow.id,
        job_id: appRow.job_id,
        channel_id: appRow.job_id,
        business_id: appRow.job_id,
        worker_id: appRow.worker_id,
        employer_id: user.id,
        agreed_job_title: "pending-trigger-override",
        agreed_pay_rate_amount: appRow.agreed_pay_rate_amount ?? 1,
        agreed_pay_rate_currency: appRow.agreed_pay_rate_currency ?? "VND",
        agreed_pay_unit: appRow.agreed_pay_unit ?? "hourly",
        agreed_schedule_summary:
          appRow.agreed_schedule_summary ?? "pending-trigger-override",
        agreed_work_location: "pending-trigger-override",
        agreed_terms_snapshot: {},
      });
    }
  }

  revalidatePath("/applications");
  revalidatePath("/business");
  return {
    ok: true,
    message:
      decision === "accepted"
        ? "Đã chấp nhận ứng viên và tạo giao dịch công việc."
        : decision === "shortlisted"
          ? "Đã chuyển ứng viên vào vòng phỏng vấn."
          : "Đã từ chối đơn ứng tuyển.",
  };
}
