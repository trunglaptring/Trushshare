import { z } from "zod";

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  displayName: z.string().trim().min(2).max(80).optional(),
});

export const updateWorkerProfileSchema = z.object({
  bio: z.string().trim().max(1000).optional(),
  availabilitySummary: z.string().trim().max(240).optional(),
  isStudent: z.boolean().default(false),
  skills: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
});

export const updatePrivateContactSchema = z.object({
  phone: z.string().trim().min(7).max(32),
  contactEmail: z.string().trim().email().max(255).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UpdateWorkerProfileInput = z.infer<
  typeof updateWorkerProfileSchema
>;
export type UpdatePrivateContactInput = z.infer<
  typeof updatePrivateContactSchema
>;
