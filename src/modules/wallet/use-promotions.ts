import { useEffect, useState } from "react";
import { z } from "zod";

const schema = z.array(z.object({
  job_id: z.uuid(),
  kind: z.enum(["boost", "urgent"]),
  started: z.iso.datetime({ offset: true }),
  expires: z.iso.datetime({ offset: true }),
}));

type Promotions = z.infer<typeof schema>;
const EMPTY: Promotions = [];

function sameRows(previous: Promotions, next: Promotions) {
  return previous.length === next.length && previous.every((row, i) => {
    const item = next[i];
    return item && item.job_id === row.job_id && item.kind === row.kind &&
      item.started === row.started && item.expires === row.expires;
  });
}

export function usePromotions(enabled = true) {
  const [items, setItems] = useState(EMPTY);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout>;
    let pending: AbortController | undefined;
    let disposed = false;

    async function refresh() {
      clearTimeout(timer);
      if (disposed || document.hidden || pending) return;
      const controller = new AbortController();
      pending = controller;
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch("/api/promotions", { signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error("Không tải được dịch vụ.");
        const rows = schema.parse(await res.json());
        const next = rows.filter(row => Date.parse(row.expires) > Date.now());
        if (!disposed) setItems(previous => sameRows(previous, next) ? previous : next);
      } catch {
        if (!disposed) setItems(EMPTY);
      } finally {
        clearTimeout(timeout);
        pending = undefined;
        if (!disposed && !document.hidden) timer = setTimeout(refresh, 30000);
      }
    }

    void refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", refresh);
      clearTimeout(timer);
      pending?.abort();
    };
  }, [enabled]);

  return enabled ? items : EMPTY;
}
