"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  SubmitFeedbackPayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import { submitFeedbackSchema } from "@/modules/feedback";

export async function submitFeedbackAction(
  input: SubmitFeedbackPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập." };
  }

  const parsed = submitFeedbackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Nội dung nhận xét không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: tx } = await supabase
    .from("work_transactions")
    .select("id, worker_id, employer_id, status")
    .eq("id", parsed.data.transactionId)
    .single();

  if (!tx) {
    return { ok: false, message: "Không tìm thấy giao dịch." };
  }

  const isWorker = tx.worker_id === user.id;
  const isEmployer = tx.employer_id === user.id;
  if (!isWorker && !isEmployer) {
    return { ok: false, message: "Bạn không tham gia giao dịch này." };
  }

  if (tx.status !== "completed") {
    return { ok: false, message: "Chỉ được đánh giá khi giao dịch đã hoàn thành." };
  }

  const { error } = await supabase.from("feedbacks").insert({
    transaction_id: tx.id,
    author_id: user.id,
    recipient_id: isWorker ? tx.employer_id : tx.worker_id,
    author_role: isWorker ? "worker" : "employer",
    work_completed_as_agreed: parsed.data.workCompletedAsAgreed,
    communication_clear: parsed.data.communicationClear,
    would_work_again: parsed.data.wouldWorkAgain,
    comment: parsed.data.comment,
  });

  if (error?.code === "23505") {
    return { ok: false, message: "Bạn đã đánh giá giao dịch này." };
  }
  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/applications");
  revalidatePath("/worker");
  return { ok: true, message: isWorker ? "Đã gửi đánh giá doanh nghiệp." : "Đã gửi đánh giá người làm." };
}
