"use server";

import { revalidatePath } from "next/cache";
import type {
  ActionResult,
  CreateBusinessPayload,
} from "@/lib/data/marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { mapDatabaseError } from "@/modules/auth/errors";
import { createBusinessSchema } from "@/modules/businesses";

export async function createBusinessAction(
  input: CreateBusinessPayload,
): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, message: "Chưa cấu hình Supabase trong .env.local." };
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      ok: false,
      message: "Vui lòng đăng nhập để đăng ký hồ sơ doanh nghiệp.",
    };
  }

  const parsed = createBusinessSchema.safeParse({
    legalName: input.legalName,
    brandName: input.brandName,
    registrationNumber: input.registrationNumber || undefined,
    businessType: input.businessType,
    headquartersAddress: input.headquartersAddress,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ??
        "Thông tin doanh nghiệp chưa hợp lệ.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("businesses").insert({
    owner_id: user.id,
    legal_name: parsed.data.legalName,
    brand_name: parsed.data.brandName,
    registration_number: parsed.data.registrationNumber ?? null,
    business_type: parsed.data.businessType,
    headquarters_address: parsed.data.headquartersAddress,
    short_description: input.shortDescription.trim() || null,
    verification_status: "pending",
  });

  if (error) {
    return { ok: false, message: mapDatabaseError(error) };
  }

  revalidatePath("/business");
  return {
    ok: true,
    message:
      "Đã tạo hồ sơ doanh nghiệp F&B. Bạn có thể tạo kênh cửa hàng và đăng tin ngay.",
  };
}
