import { z } from "zod";

export const employmentTypeSchema = z.enum(["part_time", "shift", "seasonal"]);
export const payUnitSchema = z.enum(["hourly", "shift", "daily", "monthly"]);
export const jobStatusSchema = z.enum(["draft", "open", "paused", "closed"]);

export const createJobSchema = z.object({
  channelId: z.string().uuid(),
  title: z.string().trim().min(3).max(140),
  roleType: z.string().trim().min(2).max(80),
  description: z.string().trim().min(20).max(3000),
  employmentType: employmentTypeSchema,
  payRateAmount: z.number().positive(),
  payRateCurrency: z.string().trim().length(3).default("VND"),
  payUnit: payUnitSchema,
  scheduleSummary: z.string().trim().min(3).max(240),
  workLocation: z.string().trim().min(5).max(300),
  slotsAvailable: z.number().int().min(1).max(100).default(1),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
