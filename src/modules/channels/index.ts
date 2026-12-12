import { z } from "zod";

export const createChannelSchema = z.object({
  businessId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  storeAddress: z.string().trim().min(5).max(300),
  district: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  description: z.string().trim().max(1000).optional(),
});

export type CreateChannelInput = z.infer<typeof createChannelSchema>;
