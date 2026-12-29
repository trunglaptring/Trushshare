import type { ActionResult } from "@/lib/data/marketplace-repository";

export function ActionNotice({ result }: { result?: ActionResult | null }) {
  if (!result) return null;
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={
        result.ok
          ? "w-full rounded-lg border border-accent-border bg-accent-soft px-3.5 py-2.5 text-sm text-accent"
          : "w-full rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
      }
    >
      {result.message}
    </p>
  );
}
