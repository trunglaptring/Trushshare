import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/modules/auth";
import { isSupabaseConfigured } from "@/lib/env";

export async function promotions() {
  if (!isSupabaseConfigured()) return [];
  const db = await createSupabaseServerClient();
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
    promotions(),
  ]);
  if (balance.error || entries.error || jobs.error) return null;
  return {
    balance: balance.data,
    entries: entries.data,
    jobs: jobs.data.map(job => ({
      id: job.id, title: job.title + " · " + job.channels.name,
      active: active.filter(item => item.job_id === job.id),
    })),
  };
}
