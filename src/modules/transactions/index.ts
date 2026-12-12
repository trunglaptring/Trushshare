import { z } from "zod";

export const transactionStatusSchema = z.enum([
  "active",
  "completed",
  "cancelled",
  "disputed",
]);

/**
 * Agreed employment terms captured immutably when an accepted application
 * becomes a work transaction.
 */
export const agreedTermsSnapshotSchema = z.object({
  jobTitle: z.string().trim().min(1),
  payRateAmount: z.number().positive(),
  payRateCurrency: z.string().trim().length(3),
  payUnit: z.enum(["hourly", "shift", "daily", "monthly"]),
  scheduleSummary: z.string().trim().min(1),
  workLocation: z.string().trim().min(1),
});

export type AgreedTermsSnapshot = z.infer<typeof agreedTermsSnapshotSchema>;
export type TransactionStatus = z.infer<typeof transactionStatusSchema>;
