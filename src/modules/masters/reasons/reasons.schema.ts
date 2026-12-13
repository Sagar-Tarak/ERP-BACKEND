import { z } from "zod";

export const createReasonSchema = z.object({
  name: z.string().trim().min(1).max(150),
  category: z
    .enum(["cancellation", "rejection", "return", "general"])
    .default("general"),
  description: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});

export const updateReasonSchema = createReasonSchema.partial();

export type CreateReasonInput = z.infer<typeof createReasonSchema>;
export type UpdateReasonInput = z.infer<typeof updateReasonSchema>;
