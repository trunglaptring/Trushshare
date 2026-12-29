"use client";

import { useRef, useState } from "react";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { ActionResult } from "@/lib/data/marketplace-repository";
import type { Application } from "@/lib/data/marketplace-types";
import { ActionNotice } from "./action-notice";

interface RecordAction {
  label: string;
  variant?: ButtonProps["variant"];
  run: () => ActionResult | Promise<ActionResult>;
}

/** Conflicting actions on the same record share one lock and local feedback. */
export function RecordActions({ actions }: { actions: RecordAction[] }) {
  const running = useRef(false);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<ActionResult | null>(null);

  async function handleAction(action: RecordAction) {
    if (running.current) return;
    running.current = true;
    setPending(action.label);
    setNotice(null);
    try {
      setNotice(await action.run());
    } catch {
      setNotice({
        ok: false,
        message: "Chưa rõ kết quả. Vui lòng tải lại để kiểm tra trước khi thử lại.",
      });
    } finally {
      running.current = false;
      setPending(null);
    }
  }

  if (!actions.length && !notice) return null;

  return (
    <div className="flex flex-wrap gap-2" aria-busy={Boolean(pending)}>
      {actions.map((action) => (
        <Button
          key={action.label}
          size="sm"
          variant={action.variant}
          disabled={Boolean(pending)}
          onClick={() => handleAction(action)}
        >
          {pending === action.label ? "Đang xử lý…" : action.label}
        </Button>
      ))}
      <ActionNotice result={notice} />
    </div>
  );
}

export function ApplicationDecisions({ application }: { application: Application }) {
  const { decideApplication } = useMarketplace();
  const { id, status } = application;
  const actions: RecordAction[] = [];
  if (status === "pending") {
    actions.push({
      label: "Mời phỏng vấn",
      variant: "secondary",
      run: () => decideApplication(id, "shortlisted"),
    });
  }
  if (status === "pending" || status === "shortlisted") {
    actions.push(
      { label: "Chấp nhận", run: () => decideApplication(id, "accepted") },
      { label: "Từ chối", variant: "danger", run: () => decideApplication(id, "rejected") },
    );
  }
  return <RecordActions actions={actions} />;
}
