import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { getPublicEnv } from "@/lib/env";
import { configuration, payment, validSignature } from "@/modules/wallet/sepay";

export async function POST(request: Request) {
  const config = configuration();
  if (!config) return new Response(null, { status: 503 });
  const raw = await request.text();
  if (!validSignature(request.headers, raw, config.key)) return new Response(null, { status: 401 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const args = payment(body, config.account, config.bank);
  if (!args) return Response.json({ success: true, credited: false });
  const db = createClient<Database>(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL, config.service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc("settle_sepay", args);
  if (error) return new Response(null, { status: 503 });
  if (!data) console.warn("SePay payment requires reconciliation", args.p_event);
  return Response.json({ success: true, credited: data });
}
