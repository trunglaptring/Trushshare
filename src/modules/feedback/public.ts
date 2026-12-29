import { z } from "zod";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const query = z.object({
  p_kind: z.enum(["business", "worker"]),
  p_target: z.uuid(),
  p_offset: z.number().int().nonnegative(),
});

export async function readReviews(input: z.infer<typeof query>) {
  const args = query.parse(input);
  const db = createSupabaseBrowserClient();
  const { data, error } = await db.rpc("public_reviews", args);
  if (error) throw error;
  return { items: data.slice(0, 10), more: data.length > 10 };
}
