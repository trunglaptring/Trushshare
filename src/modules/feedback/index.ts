import { z } from "zod";

/**
 * Bilateral factual feedback tied to a completed work transaction.
 * By platform rule, no numeric scores or public rankings are collected.
 */
export const submitFeedbackSchema = z.object({
  transactionId: z.string().uuid(),
  workCompletedAsAgreed: z.boolean(),
  communicationClear: z.boolean(),
  wouldWorkAgain: z.boolean(),
  comment: z.string().trim().min(5).max(1000),
});

export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>;
