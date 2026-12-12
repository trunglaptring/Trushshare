import { z } from "zod";

export const applicationStatusSchema = z.enum([
  "pending",
  "shortlisted",
  "accepted",
  "rejected",
  "withdrawn",
]);

export const submitApplicationSchema = z.object({
  jobId: z.string().uuid(),
  coverNote: z.string().trim().max(1000).optional(),
  availabilityNote: z.string().trim().max(300).optional(),
});

export type SubmitApplicationInput = z.infer<typeof submitApplicationSchema>;
