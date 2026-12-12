import { z } from "zod";

export const disputeCategorySchema = z.enum([
  "payment",
  "schedule_mismatch",
  "safety_conduct",
  "terms_breach",
  "other",
]);

export const disputeStatusSchema = z.enum([
  "submitted",
  "under_review",
  "resolved_no_action",
  "resolved_mutual",
  "resolved_action_taken",
  "dismissed",
]);

export const createDisputeSchema = z.object({
  transactionId: z.string().uuid(),
  category: disputeCategorySchema,
  summary: z.string().trim().min(20).max(2000),
});

export type CreateDisputeInput = z.infer<typeof createDisputeSchema>;
export type DisputeStatus = z.infer<typeof disputeStatusSchema>;
