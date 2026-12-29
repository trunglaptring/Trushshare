import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";

export async function promotions() {
  if (!isSupabaseConfigured()) return [];
  // Public polling never needs a session or a cookie refresh.
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = getPublicEnv();
  const db = createClient<Database>(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return readPromotions(db);
}

async function readPromotions(db: SupabaseClient<Database>) {
  const { data, error } = await db.rpc("current_promotions");
  if (error) throw new Error("Không đọc được dịch vụ.");
  return data;
}

export async function readWallet() {
  const user = await getAuthenticatedUser();
  if (!user) return null;
  const db = await createSupabaseServerClient();
  const [balance, entries, jobs, active] = await Promise.all([
    db.rpc("wallet_balance"),
    db.from("wallet_entries").select("id,amount,kind,created_at,order_code,job_id").order("created_at",{ascending:false}).limit(15),
    db.from("jobs").select("id,title,channels!inner(name,businesses!inner(owner_id))")
      .eq("channels.businesses.owner_id",user.id).eq("channels.is_active",true).eq("status","open"),
    readPromotions(db),
  ]);
  if (balance.error || entries.error || jobs.error) return null;
  const activeByJob = new Map<string, typeof active>();
  for (const item of active) {
    const items = activeByJob.get(item.job_id) ?? [];
    items.push(item);
    activeByJob.set(item.job_id, items);
  }
  return {
    balance: balance.data,
    entries: entries.data,
    jobs: jobs.data.map(job => ({
      id: job.id, title: job.title + " · " + job.channels.name,
      active: activeByJob.get(job.id) ?? [],
    })),
  };
}
