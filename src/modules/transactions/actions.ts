"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";

export async function confirmTransactionCompletionAction(
  transactionId: string,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: tx } = await supabase
    .from("work_transactions")
    .select("id, worker_id, employer_id")
    .eq("id", transactionId)
    .single();

  if (!tx) {
    return { ok: false, message: "Không tìm thấy giao dịch." };
  }

  const nowIso = new Date().toISOString();
  const payload =
    tx.worker_id === user.id
      ? { worker_completed_confirmed_at: nowIso }
      : tx.employer_id === user.id
        ? { employer_completed_confirmed_at: nowIso }
        : null;

  if (!payload) {
    return { ok: false, message: "Bạn không phải bên tham gia giao dịch này." };
  }

  const { error } = await supabase
    .from("work_transactions")
    .update(payload)
    .eq("id", transactionId);

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/applications");
  return {
    ok: true,
    message: "Đã ghi nhận xác nhận hoàn thành giao dịch.",
  };
}
