import { useEffect, useState } from "react";
import { z } from "zod";

const schema = z.array(z.object({
  job_id: z.uuid(), kind: z.enum(["boost","urgent"]),
  started: z.iso.datetime({offset:true}), expires: z.iso.datetime({offset:true}),
}));

export function usePromotions() {
  const [items, setItems] = useState<z.infer<typeof schema>>([]);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const res = await fetch("/api/promotions", { signal: controller.signal, cache: "no-store" });
        const rows = schema.parse(await res.json());
        setItems(rows.filter(row => Date.parse(row.expires) > Date.now()));
      } catch {
        if (!controller.signal.aborted) setItems([]);
      }
    }
    void refresh();
    const interval = setInterval(refresh, 30000);
    return () => { clearInterval(interval); controller.abort(); };
  }, []);
  return items;
}
