import { z } from "zod";

export const verificationDecisionSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["verified", "rejected"]),
  reviewNote: z.string().trim().min(3).max(500),
});

export const recordAdminActionSchema = z.object({
  actionType: z.string().trim().min(2).max(100),
  targetTable: z.string().trim().min(2).max(100),
  targetId: z.string().uuid(),
  reason: z.string().trim().min(5).max(1000),
});

export type VerificationDecisionInput = z.infer<
  typeof verificationDecisionSchema
>;
export type RecordAdminActionInput = z.infer<typeof recordAdminActionSchema>;
