"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAuthenticatedUser } from "@/modules/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { configuration } from "./sepay";
import { offers } from "./index";

export async function deposit(amount: number) {
  const config = configuration();
  if (!config || !z.number().int().min(10000).max(10000000).safeParse(amount).success ||
      !(await getAuthenticatedUser())) return null;
  const db = await createSupabaseServerClient();
  const { data } = await db.from("wallet_orders").insert({ amount }).select("code").single();
  if (!data) return null;
  const { account, bank } = config;
  const params = new URLSearchParams({ bank, acc: account, amount: String(amount), des: data.code });
  return { account, bank, amount, code: data.code, url: "https://vietqr.app/img?" + params };
}

export async function purchase(input: unknown) {
  const parsed = z.object({
    job: z.uuid(), request: z.uuid(), kind: z.enum(["boost","urgent"]), price: z.number().int(),
  }).safeParse(input);
  if (!parsed.success || !(await getAuthenticatedUser())) return "invalid";
  const { job, request, kind, price } = parsed.data;
  if (price !== offers[kind].price) return "invalid";
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("buy_promotion", {
    p_job: job, p_request: request, p_kind: kind, p_price: price,
  });
  if (error) return "error";
  if (data === "ok") {
    revalidatePath("/");
    revalidatePath("/business/wallet");
  }
  return data;
}
