import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { TransactionStatus } from "@/modules/transactions";

const statuses = {
  active: { variant: "pending", label: "Đang thực hiện" },
  completed: { variant: "verified", label: "Đã hoàn thành" },
  cancelled: { variant: "neutral", label: "Đã hủy" },
  disputed: { variant: "pending", label: "Đang tranh chấp" },
} satisfies Record<TransactionStatus, { variant: BadgeProps["variant"]; label: string }>;

export function TransactionBadge({ status }: { status: TransactionStatus }) {
  const { variant, label } = statuses[status];
  return <Badge variant={variant}>{label}</Badge>;
}
