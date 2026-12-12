"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  CreateChannelPayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import { createChannelSchema } from "@/modules/channels";

function toSlug(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${base || "channel"}-${Date.now().toString(36)}`;
}

export async function createChannelAction(
  input: CreateChannelPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return { ok: false, message: "Vui lòng đăng nhập để tạo kênh cửa hàng." };
  }

  const parsed = createChannelSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Thông tin kênh cửa hàng không hợp lệ." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("channels").insert({
    business_id: parsed.data.businessId,
    name: parsed.data.name,
    slug: toSlug(parsed.data.name),
    store_address: parsed.data.storeAddress,
    district: parsed.data.district,
    city: parsed.data.city,
    description: parsed.data.description ?? null,
    is_active: true,
  });

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/business");
  return { ok: true, message: "Đã tạo kênh tuyển dụng cửa hàng mới." };
}
