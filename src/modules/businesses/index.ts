import { z } from "zod";

export const createBusinessSchema = z.object({
  legalName: z.string().trim().min(2).max(160),
  brandName: z.string().trim().min(2).max(120),
  registrationNumber: z.string().trim().min(3).max(64).optional(),
  businessType: z.string().trim().min(2).max(80),
  headquartersAddress: z.string().trim().min(5).max(300),
});

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
